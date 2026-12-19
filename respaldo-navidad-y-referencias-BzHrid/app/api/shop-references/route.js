import {isSensitiveReference} from "../../_lib/gkgCouponRules.mjs";
import {nonnegativePage,problem,result,rows,shopActor,shopDatabase,ShopProblem} from "../../_lib/gkgCouponServer";

export const dynamic="force-dynamic";

export async function GET(request){
  try{
    const params=new URL(request.url).searchParams,page=nonnegativePage(params.get("page")),db=shopDatabase();
    if(params.get("view")==="moderate"){
      await shopActor(request,db,true);
      // Read the genuine records from every month. Contact information, IPs
      // and user IDs aren't needed for reference moderation or publication.
      const all=rows(await db.from("giveaway_entries").select("id,service_rating,comment,entry_date,publish_reference")
        .gte("service_rating",1).lte("service_rating",5).not("comment","is",null)
        .order("entry_date",{ascending:false}).order("id",{ascending:false}).range(page*20,page*20+20));
      const live=all.length?rows(await db.from("gkg_shop_references").select("id,source_entry").is("hidden_at",null).in("source_entry",all.map(r=>String(r.id)))):[];
      return result({rows:all.slice(0,20).map(r=>({...r,published:live.find(v=>v.source_entry===String(r.id))?.id,privateText:isSensitiveReference(r.comment)})),more:all.length>20});
    }
    const res=await db.from("gkg_shop_references").select("id,public_name,stars,comment,review_date",{count:"exact"})
      .is("hidden_at",null).order("review_date",{ascending:false}).order("id",{ascending:false}).range(page*21,page*21+20);
    return result({rows:rows(res),total:res.count??0,more:(page+1)*21<(res.count??0)});
  }catch(error){return problem(error);}
}

export async function POST(request){
  try{
    const db=shopDatabase(),actor=await shopActor(request,db,true),body=await request.json().catch(()=>null);
    if(!body||typeof body.id!=="string"||!/^[-\w]{1,70}$/.test(body.id)||!["publish","hide"].includes(body.action))throw new ShopProblem("invalid");
    if(body.action==="hide"){
      rows(await db.from("gkg_shop_references").update({hidden_at:new Date().toISOString()}).eq("source_entry",body.id).is("hidden_at",null));
      return result({ok:true});
    }
    const entry=rows(await db.from("giveaway_entries").select("id,service_rating,comment,entry_date,publish_reference").eq("id",body.id).maybeSingle());
    if(!entry||(!entry.publish_reference&&body.permission!==true))throw new ShopProblem("permission",409);
    const comment=String(entry.comment??"").trim();
    if(!comment||comment.length>2000||!Number.isInteger(entry.service_rating)||entry.service_rating<1||entry.service_rating>5||isSensitiveReference(comment))throw new ShopProblem("reference",409);
    rows(await db.from("gkg_shop_references").upsert({source_entry:String(entry.id),stars:entry.service_rating,comment,
      review_date:entry.entry_date,published_by:actor.id,hidden_at:null},{onConflict:"source_entry"}));
    return result({ok:true});
  }catch(error){return problem(error);}
}
