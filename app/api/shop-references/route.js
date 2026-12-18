import {isSensitiveReference,UUID} from "../../_lib/gkgCouponRules.mjs";
import {nonnegativePage,problem,result,rows,shopActor,shopDatabase,ShopProblem} from "../../_lib/gkgCouponServer";
import {readReferenceJson} from "../../_lib/gkgReferencePhoto.mjs";

export const dynamic="force-dynamic";
export const runtime="nodejs";

const legacyNames=new Set(["cliente de ganker games","usuario de ganker games","referencia anónima","referencia anonima","anonymous review"]);
const referenceName=name=>{
  const label=typeof name==="string"?name.trim():"";
  return label&&!legacyNames.has(label.toLowerCase())?label:null;
};

export async function GET(request){
  try{
    const params=new URL(request.url).searchParams,page=nonnegativePage(params.get("page")),db=shopDatabase();
    if(params.has("photo")){
      const id=params.get("photo");
      if(!UUID.test(id))return result({error:"not_found"},404);
      const encoded=rows(await db.rpc("gkg_visible_reference_photo",{p_id:id}));
      if(!encoded)return result({error:"not_found"},404);
      return new Response(Buffer.from(encoded,"base64"),{headers:{
        "Content-Type":"image/jpeg","Content-Disposition":"inline; filename=referencia-gkg.jpg",
        "Cache-Control":"no-store","X-Content-Type-Options":"nosniff",
      }});
    }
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
    const res=await db.from("gkg_shop_references").select("id,public_name,stars,comment,review_date,has_reference_photo",{count:"exact"})
      .is("hidden_at",null).order("review_date",{ascending:false}).order("id",{ascending:false}).range(page*21,page*21+20);
    return result({rows:rows(res).map(({has_reference_photo,...review})=>({...review,
      public_name:referenceName(review.public_name),
      photo:has_reference_photo?`/api/shop-references?photo=${encodeURIComponent(review.id)}`:null,
    })),total:res.count??0,more:(page+1)*21<(res.count??0)});
  }catch(error){return problem(error);}
}

export async function POST(request){
  try{
    const db=shopDatabase(),body=await readReferenceJson(request);
    if(body?.action==="show-own-name"||body?.action==="hide-own-name"){
      const actor=await shopActor(request,db);
      const update=await db.rpc("gkg_set_legacy_reference_name",{p_user:actor.id,p_show:body.action==="show-own-name"});
      if(["PGRST202","42883"].includes(update.error?.code))throw new ShopProblem("reference_setup",503);
      const state=rows(update);
      if(state?.error)throw new ShopProblem(state.error,409);
      return result({ok:true,updated:state.updated});
    }
    const actor=await shopActor(request,db,true);
    if(!body||typeof body.id!=="string"||!/^[-\w]{1,70}$/.test(body.id)||!["publish","hide"].includes(body.action))throw new ShopProblem("invalid");
    if(body.action==="hide"){
      rows(await db.from("gkg_shop_references").update({hidden_at:new Date().toISOString()}).eq("source_entry",body.id).is("hidden_at",null));
      return result({ok:true});
    }
    const entry=rows(await db.from("giveaway_entries").select("id,service_rating,comment,entry_date,publish_reference").eq("id",body.id).maybeSingle());
    if(!entry?.publish_reference)throw new ShopProblem("permission",409);
    const comment=String(entry.comment??"").trim();
    if(!comment||comment.length>2000||!Number.isInteger(entry.service_rating)||entry.service_rating<1||entry.service_rating>5||isSensitiveReference(comment))throw new ShopProblem("reference",409);
    const old=rows(await db.from("gkg_shop_references").select("id").eq("source_entry",body.id).maybeSingle());
    if(old)rows(await db.from("gkg_shop_references").update({hidden_at:null,published_by:actor.id}).eq("id",old.id));
    else rows(await db.from("gkg_shop_references").insert({source_entry:String(entry.id),stars:entry.service_rating,comment,
      review_date:entry.entry_date,published_by:actor.id}));
    return result({ok:true});
  }catch(error){return problem(error);}
}
