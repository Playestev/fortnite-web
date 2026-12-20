import {createServerClient} from "@supabase/ssr";
import {cookies} from "next/headers";
import {accountCookieOptions,finishGoogle} from "../../_lib/gkgAccountAccess.mjs";

export const dynamic="force-dynamic";

export async function GET(request){
  const url=new URL(request.url);
  const destination=await finishGoogle(url,async code=>{
    if(process.env.NEXT_PUBLIC_GKG_GOOGLE!=="1")return null;
    const jar=await cookies();
    const supabase=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{
        cookieOptions:accountCookieOptions(url.protocol),
        cookies:{getAll:()=>jar.getAll(),setAll:items=>{
          for(const {name,value,options} of items)jar.set(name,value,options);
        }},
      });
    return supabase.auth.exchangeCodeForSession(code);
  });
  return new Response(null,{status:303,headers:{Location:destination,"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"}});
}
