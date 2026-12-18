import {NextResponse} from "next/server";
import {GET as currentShop} from "../shop/route";
import {createShopDisplayCache,displayCacheSeconds} from "../../_lib/gkgShopFast.mjs";

export const runtime="nodejs";
export const dynamic="force-dynamic";

const loadDisplay=createShopDisplayCache(async language=>{
  const upstream=await currentShop(new Request(`https://gkg.invalid/api/shop?lang=${language}`));
  if(!upstream.ok)throw Error("catalog");
  const data=await upstream.json();
  return [data?.items,data?.shop,data?.data?.items,data?.data?.shop,data].find(Array.isArray);
});

export async function GET(request){
  try{
    const language=new URL(request.url).searchParams.get("lang");
    const snapshot=await loadDisplay(language);
    const ttl=displayCacheSeconds(snapshot.at);
    if(!ttl)return NextResponse.json({error:"rotation"},{status:503,headers:{"Cache-Control":"no-store"}});
    return NextResponse.json(snapshot,{headers:{"Cache-Control":`public, max-age=${Math.min(ttl,12)}, s-maxage=${ttl}`}});
  }catch{
    return NextResponse.json({error:"catalog"},{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
