import {UUID} from "./gkgCouponRules.mjs";
import {anonymousDraft,CREATOR_PAGE_SIZE,historyStatus,isAnonymousLabel,isPublicReviewText,isRedactionOnly,normalizeBatch,safeAvatar,trimSearch,validEntryId} from "./gkgCreatorCouponBatch.mjs";

const SETUP=new Set(["PGRST202","PGRST204","42P01","42883","42703"]);
const bodyLimit=18_000;
async function boundedJson(request){
  if(!request.body||Number(request.headers.get("content-length")??0)>bodyLimit)return null;
  const reader=request.body.getReader(),chunks=[];
  let length=0;
  try{
    for(;;){
      const {value,done}=await reader.read();
      if(done)break;
      length+=value.byteLength;
      if(length>bodyLimit){await reader.cancel().catch(()=>{});return null;}
      chunks.push(Buffer.from(value));
    }
    return JSON.parse(Buffer.concat(chunks,length).toString("utf8"));
  }catch{return null;}
  finally{reader.releaseLock();}
}

const refPage=20;
const referenceFields="id,service_rating,comment,entry_date,publish_reference,user_id,fortnite_name";
const states=new Set(["all","ok","used","expired","archived"]);
const uuidFilter=id=>typeof id==="string"&&UUID.test(id);

export function creatorPrograms({shopDatabase,shopActor,confirmCreatorPassword,nonnegativePage,result,problem,ShopProblem,supabaseUrl}){
  const unwrap=reply=>{
    if(reply.error)throw new ShopProblem(SETUP.has(reply.error.code)?"creator_programs_setup":"unavailable",503);
    return reply.data;
  };
  const compactUser=(row,origin)=>({id:row.id,email:row.email||null,ganker_user:row.ganker_user||null,fortnite_user:row.fortnite_user||null,
    display_name:row.display_name||null,avatar_url:safeAvatar(row.avatar_url,supabaseUrl,origin)});
  const withProfiles=async(db,entries)=>{
    const ids=[...new Set(entries.map(e=>e.user_id).filter(uuidFilter))];
    const profile=ids.length?unwrap(await db.from("profiles").select("id,ganker_user,fortnite_user,display_name").in("id",ids)):[];
    const map=new Map((profile??[]).map(p=>[p.id,p]));
    return e=>{
      const p=map.get(e.user_id);
      return anonymousDraft(e.comment,[e.fortnite_name,p?.ganker_user,p?.fortnite_user,p?.display_name]);
    };
  };

  async function GET(request){
    try{
      const url=new URL(request.url),params=url.searchParams,view=params.get("view"),page=nonnegativePage(params.get("page"));
      const db=shopDatabase(),actor=await shopActor(request,db,true);
      if(view==="users"){
        const items=unwrap(await db.rpc("gkg_creator_coupon_recipients",{p_query:trimSearch(params.get("q")),p_page:page}))??[];
        return result({users:items.slice(0,CREATOR_PAGE_SIZE).map(row=>compactUser(row,url.origin)),more:items.length>CREATOR_PAGE_SIZE});
      }
      if(view==="issued"){
        const status=params.get("status")??"all";
        if(!states.has(status))throw new ShopProblem("invalid");
        const items=unwrap(await db.rpc("gkg_creator_issued_coupons",{p_issuer:actor.id,p_query:trimSearch(params.get("q")),p_status:status,p_page:page}))??[];
        return result({coupons:items.slice(0,CREATOR_PAGE_SIZE).map(row=>({id:row.coupon_id,amount:row.amount,source_kind:row.source_kind,
          created_at:row.created_at,expires_at:row.expires_at,status:historyStatus(row),assignee:compactUser({...row,id:row.owner_id},url.origin)})),more:items.length>CREATOR_PAGE_SIZE});
      }
      if(view==="references"){
        const month=params.get("month")??"";
        if(month&&!/^20\d\d-(?:0[1-9]|1[0-2])$/.test(month))throw new ShopProblem("invalid");
        let query=db.from("giveaway_entries").select(referenceFields).gte("service_rating",1).lte("service_rating",5).not("comment","is",null);
        if(month){
          const [year,m]=month.split("-").map(Number),next=`${year+(m===12?1:0)}-${String(m===12?1:m+1).padStart(2,"0")}-01`;
          query=query.gte("entry_date",`${month}-01`).lt("entry_date",next);
        }
        const all=unwrap(await query.order("entry_date",{ascending:false,nullsFirst:false}).order("id",{ascending:false}).range(page*refPage,page*refPage+refPage))??[];
        const displayed=all.slice(0,refPage),toDraft=await withProfiles(db,displayed);
        const live=displayed.length?unwrap(await db.from("gkg_shop_references").select("id,source_entry,public_name,hidden_at,creator_anonymous,has_reference_photo")
          .in("source_entry",displayed.map(e=>String(e.id)))):[];
        const indexed=new Map((live??[]).map(row=>[row.source_entry,row]));
        return result({rows:displayed.map(entry=>{
          const current=indexed.get(String(entry.id)),preview=toDraft(entry);
          return {id:String(entry.id),stars:Number(entry.service_rating),date:entry.entry_date,
            original:String(entry.comment??"").slice(0,2000),preview,can_publish:isPublicReviewText(preview)&&Boolean(entry.entry_date),
            needs_permission:entry.publish_reference!==true,
            visible:Boolean(current&&!current.hidden_at),anonymous:Boolean(current?.creator_anonymous||current&&!current.has_reference_photo&&isAnonymousLabel(current.public_name))};
        }),more:all.length>refPage});
      }
      return result({error:"invalid"},400);
    }catch(error){return problem(error);}
  }

  async function POST(request){
    try{
      const db=shopDatabase(),actor=await shopActor(request,db,true),body=await boundedJson(request);
      if(body?.action==="grant-batch"){
        const batch=normalizeBatch(body);
        if(batch.error)throw new ShopProblem(batch.error);
        await confirmCreatorPassword(db,actor,body.password);
        const issued=unwrap(await db.rpc("gkg_creator_grant_coupon_batch_v2",{p_issuer:actor.id,p_request:batch.request,p_owners:batch.recipients,p_amounts:batch.amounts}));
        if(issued?.error)throw new ShopProblem(issued.error,409);
        if(issued?.count!==batch.recipients.length*batch.amounts.length)throw new ShopProblem("unavailable",503);
        return result({count:issued.count,recipients:batch.recipients.length,per_person:batch.amounts.length,replayed:issued.replayed===true},issued.replayed?200:201);
      }
      if(body?.action!=="publish-anonymous"||!validEntryId(body.id)||body.checked!==true||typeof body.comment!=="string")throw new ShopProblem("invalid");
      const entry=unwrap(await db.from("giveaway_entries").select(referenceFields).eq("id",body.id).maybeSingle());
      if(!entry||!entry.entry_date)throw new ShopProblem("reference",409);
      if(entry.publish_reference!==true&&body.permission!==true)throw new ShopProblem("permission",409);
      const [draft,comment]=[(await withProfiles(db,[entry]))(entry),body.comment.trim()];
      if(!isPublicReviewText(draft)||!isRedactionOnly(draft,comment))throw new ShopProblem("reference_redaction",409);
      const published=unwrap(await db.rpc("gkg_creator_publish_anonymous_review",{p_source:body.id,p_actor:actor.id,
        p_original:entry.comment,p_comment:comment,p_permission:body.permission===true}));
      if(published?.error)throw new ShopProblem(published.error,409);
      if(!published?.id)throw new ShopProblem("unavailable",503);
      return result({ok:true});
    }catch(error){return problem(error);}
  }
  return {GET,POST};
}
