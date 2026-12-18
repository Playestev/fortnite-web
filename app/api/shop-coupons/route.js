import {GET as liveCatalogue} from "../shop/route";
import {canonicalCart,couponAvailability,couponCode,MAX_COUPON,priceCart,UUID,validCode} from "../../_lib/gkgCouponRules.mjs";
import {confirmCreatorPassword,nonnegativePage,problem,result,rows,shopActor,shopDatabase,ShopProblem} from "../../_lib/gkgCouponServer";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const linesIdentical=(a,b)=>JSON.stringify(canonicalCart(a))===JSON.stringify(canonicalCart(b));
const orderFields="id,coupon_id,request_id,items,subtotal,discount,remaining,created_at,fulfilled_at";
const couponFields="id,code,amount,source_kind,created_at,archived_at,expires_at,redeemed_at";
const orderFor=async(db,owner,requestId)=>rows(await db.from("gkg_coupon_orders").select(orderFields).eq("owner_id",owner).eq("request_id",requestId).maybeSingle());

export async function GET(request){
  try{
    const db=shopDatabase(),params=new URL(request.url).searchParams,view=params.get("view")??"mine";
    const actor=await shopActor(request,db,!['mine','receipts'].includes(view)),page=nonnegativePage(params.get("page"));
    if(view==="mine"){
      const listing=await db.from("gkg_shop_coupons").select(couponFields,{count:"exact"}).eq("owner_id",actor.id).order("created_at",{ascending:false}).order("id").range(page*30,page*30+30);
      const coupons=rows(listing);
      const ids=coupons.slice(0,30).map(c=>c.id);
      const orders=ids.length?rows(await db.from("gkg_coupon_orders").select(orderFields).eq("owner_id",actor.id).in("coupon_id",ids)):[];
      return result({coupons:coupons.slice(0,30).map(c=>{
        const status=couponAvailability(c);
        return {...c,code:status==="ok"?c.code:undefined,status};
      }),orders,total:listing.count??0,more:coupons.length>30});
    }
    if(view==="receipts"){
      const orders=rows(await db.from("gkg_coupon_orders").select(orderFields).eq("owner_id",actor.id)
        .order("created_at",{ascending:false}).order("id").range(page*24,page*24+24));
      return result({orders:orders.slice(0,24),more:orders.length>24});
    }
    if(view==="users"){
      const raw=String(params.get("q")??"").trim().slice(0,60),q=raw.replace(/[^\p{L}\p{N} .-]/gu,"");
      let query=db.from("profiles").select("id,display_name,ganker_user,fortnite_user").order("display_name",{ascending:true,nullsFirst:false}).order("id");
      if(q)query=query.or(["display_name","ganker_user","fortnite_user"].map(field=>`${field}.ilike.*${q}*`).join(","));
      const users=rows(await query.range(page*24,page*24+24));
      return result({users:users.slice(0,24),more:users.length>24});
    }
    if(view==="orders"){
      const all=rows(await db.from("gkg_coupon_orders").select(`${orderFields},gkg_shop_coupons!inner(code,amount,archived_at)`).is("gkg_shop_coupons.archived_at",null).order("created_at",{ascending:false}).order("id").range(page*24,page*24+24));
      return result({orders:all.slice(0,24),more:all.length>24});
    }
    if(view==="legacy"){
      const all=rows(await db.from("vip_rewards").select("id,profile_id,reward_name,status,reward_type,created_at").eq("reward_type","sorteo")
        .order("created_at",{ascending:false}).order("id").range(page*40,page*40+40));
      const archived=all.length?rows(await db.from("gkg_legacy_prize_archive").select("reward_id").in("reward_id",all.map(r=>String(r.id)))):[];
      const hidden=new Set(archived.map(r=>r.reward_id)),available=all.slice(0,40).filter(r=>!hidden.has(String(r.id)));
      const ids=[...new Set(available.map(r=>r.profile_id).filter(Boolean))];
      const labels=ids.length?rows(await db.from("profiles").select("id,ganker_user,display_name").in("id",ids)):[];
      return result({legacy:available.map(r=>({...r,profile:labels.find(p=>p.id===r.profile_id)})),more:all.length>40});
    }
    return result({error:"invalid"},400);
  }catch(error){return problem(error);}
}

export async function POST(request){
  try{
    const body=await request.json().catch(()=>null);
    if(!body||typeof body.action!=="string")throw new ShopProblem("invalid");
    const db=shopDatabase(),checkout=["preview","checkout"].includes(body.action),actor=await shopActor(request,db,!checkout);
    if(body.action==="grant"||body.action==="legacy-convert"){
      if(!Number.isInteger(body.amount)||body.amount<1||body.amount>MAX_COUPON)throw new ShopProblem("amount");
      if(body.action==="grant"&&(!UUID.test(body.owner_id??"")||!UUID.test(body.request_id??"")))throw new ShopProblem("invalid");
      await confirmCreatorPassword(db,actor,body.password);
      if(body.action==="legacy-convert"){
        if(typeof body.reward!="string"||!/^[-\w]{1,70}$/.test(body.reward)||body.confirmed!==true)throw new ShopProblem("invalid");
        const state=rows(await db.rpc("gkg_convert_legacy_prizes",{p_manager:actor.id,p_only:body.reward,p_confirm_processing:true,p_amount:body.amount}));
        if(state?.converted!==1)throw new ShopProblem("legacy",409);
        return result({converted:true});
      }
      const source=`${actor.id}:${body.request_id}`;
      rows(await db.from("gkg_shop_coupons").upsert({owner_id:body.owner_id,issued_by:actor.id,amount:body.amount,source_kind:"creator",source_key:source},
        {onConflict:"source_kind,source_key",ignoreDuplicates:true}));
      const saved=rows(await db.from("gkg_shop_coupons").select(`${couponFields},owner_id`).eq("source_kind","creator").eq("source_key",source).single());
      if(saved?.owner_id!==body.owner_id||saved.amount!==body.amount)throw new ShopProblem("request",409);
      return result({coupon:saved},201);
    }
    if(body.action==="archive-legacy"){
      if(typeof body.reward!=="string"||!/^[-\w]{1,70}$/.test(body.reward))throw new ShopProblem("invalid");
      if(!rows(await db.rpc("gkg_archive_claimed_prize",{p_manager:actor.id,p_reward:body.reward})))throw new ShopProblem("legacy",409);
      return result({archived:true});
    }
    if(body.action==="fulfill"||body.action==="archive-order"){
      if(!UUID.test(body.id??""))throw new ShopProblem("invalid");
      const order=rows(await db.from("gkg_coupon_orders").select("id,coupon_id,fulfilled_at").eq("id",body.id).maybeSingle());
      if(!order)throw new ShopProblem("invalid",404);
      if(body.action==="fulfill")rows(await db.from("gkg_coupon_orders").update({fulfilled_at:new Date().toISOString(),fulfilled_by:actor.id}).eq("id",order.id).is("fulfilled_at",null));
      else{
        if(!order.fulfilled_at)throw new ShopProblem("legacy",409);
        rows(await db.from("gkg_shop_coupons").update({archived_at:new Date().toISOString()}).eq("id",order.coupon_id).is("archived_at",null));
      }
      return result({ok:true});
    }
    if(!checkout)throw new ShopProblem("invalid");
    const code=couponCode(body.code);
    if(!validCode(code))throw new ShopProblem("coupon",404);
    const c=rows(await db.from("gkg_shop_coupons").select("id,amount,archived_at,expires_at,redeemed_at").eq("code",code).maybeSingle());
    if(!c)throw new ShopProblem("coupon",404);
    if(body.action==="preview"){
      const state=couponAvailability(c);
      if(state!=="ok")throw new ShopProblem(state,state==="unavailable"?503:409);
      return result({code,amount:c.amount,expires_at:c.expires_at});
    }
    const lines=canonicalCart(body.items);
    if(!lines||!UUID.test(body.request_id??"")||!Number.isSafeInteger(body.subtotal)||body.subtotal<1)throw new ShopProblem("cart");
    let previous=await orderFor(db,actor.id,body.request_id);
    if(previous){
      if(previous.coupon_id!==c.id||previous.subtotal!==body.subtotal||!linesIdentical(previous.items,lines))throw new ShopProblem("request",409);
      return result({order:previous});
    }
    const status=couponAvailability(c);
    if(status!=="ok")throw new ShopProblem(status,status==="unavailable"?503:409);
    const catalogue=await liveCatalogue(new Request("https://gkg.invalid/api/shop?lang=es-419"));
    if(!catalogue.ok)throw new ShopProblem("catalog",502);
    const items=priceCart(lines,await catalogue.json());
    if(!items)throw new ShopProblem("catalog",409);
    const confirmed=rows(await db.rpc("gkg_coupon_checkout",{p_owner:actor.id,p_code:code,p_request:body.request_id,p_items:items,p_expected:body.subtotal}));
    if(confirmed?.error==="request"){
      previous=await orderFor(db,actor.id,body.request_id);
      if(previous?.coupon_id===c.id&&previous.subtotal===body.subtotal&&linesIdentical(previous.items,lines))return result({order:previous});
    }
    if(confirmed?.error)throw new ShopProblem(confirmed.error,409);
    if(!confirmed?.order?.id)throw new ShopProblem("unavailable",503);
    return result({order:confirmed.order},201);
  }catch(error){return problem(error);}
}
