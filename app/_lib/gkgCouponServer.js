import {createClient} from "@supabase/supabase-js";
import {NextResponse} from "next/server";
import {UUID} from "./gkgCouponRules.mjs";
import {couponCreatorAccess} from "./gkgCouponCreator.mjs";

const opts={auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false}};
export class ShopProblem extends Error{
  constructor(code,status=400){super(code);this.status=status;}
}
export const result=(payload,status=200)=>NextResponse.json(payload,{status,headers:{"Cache-Control":"no-store"}});
export function problem(error){
  return error instanceof ShopProblem?result({error:error.message},error.status):result({error:"unavailable"},503);
}
export function shopDatabase(){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key)throw new ShopProblem("unavailable",503);
  return createClient(url,key,opts);
}
export async function shopActor(request,db,manager=false){
  const token=/^Bearer ([^\s]{30,8192})$/.exec(request.headers.get("authorization")??"")?.[1];
  if(!token)throw new ShopProblem("session",401);
  const {data,error}=await db.auth.getUser(token);
  const user=data?.user;
  if(error||!UUID.test(user?.id??""))throw new ShopProblem("session",401);
  if(manager){
    const access=await couponCreatorAccess(user,process.env.GKG_COUPON_CREATOR_IDS,
      id=>db.rpc("gkg_coupon_creator_access",{p_user:id}));
    if(access!=="ok")throw new ShopProblem(access,access==="creator_setup"||access==="unavailable"?503:403);
  }
  return user;
}
export async function confirmCreatorPassword(db,user,password){
  if(typeof password!=="string"||!password||password.length>1024||!user.email)throw new ShopProblem("password",403);
  const {data:permit,error:attemptError}=await db.rpc("gkg_coupon_authorize_attempt",{p_manager:user.id});
  if(attemptError)throw new ShopProblem("unavailable",503);
  if(!permit)throw new ShopProblem("attempts",429);
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!anon)throw new ShopProblem("unavailable",503);
  const verifier=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,anon,opts);
  const {data,error}=await verifier.auth.signInWithPassword({email:user.email,password});
  if(error||data?.user?.id!==user.id)throw new ShopProblem(error?.status===429?"attempts":"password",error?.status===429?429:403);
  // End this short-lived, server-only verification session without touching
  // the user's browser session. Never include tokens or the password in logs.
  await verifier.auth.signOut({scope:"local"});
  await db.from("gkg_coupon_password_attempts").delete().eq("manager",user.id);
}
export const rows=({data,error})=>{if(error)throw new ShopProblem("unavailable",503);return data;};
export function nonnegativePage(value){const n=Number(value);return Number.isSafeInteger(n)&&n>=0&&n<10000?n:0;}
