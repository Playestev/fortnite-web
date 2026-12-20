export const PASSKEY_LIMIT=4;
export const GOOGLE_CALLBACK="/auth/gkg-google";
const APP_ORIGIN="https://app.invalid";
const RETURN_PAGES=new Set(["/perfil","/tienda","/ganker-island"]);
const expired=new Set(["session_not_found","refresh_token_not_found","refresh_token_already_used","user_not_found","user_banned"]);

export function accountCookieOptions(protocol){
  return {path:"/",sameSite:"lax",secure:protocol==="https:",maxAge:400*24*60*60};
}

export function loginDestination(value){
  if(typeof value!=="string"||value.length>1500||!value.startsWith("/")||value.startsWith("//")||/[\\\s\p{Cc}]/u.test(value))return "/perfil";
  try{
    const url=new URL(value,APP_ORIGIN);
    return url.origin===APP_ORIGIN&&RETURN_PAGES.has(url.pathname)?url.pathname+url.search+url.hash:"/perfil";
  }catch{return "/perfil";}
}

export function loginContext(href){
  const url=new URL(href),params=url.searchParams;
  const authFlow=params.has("code")||params.has("token_hash")||params.has("error")||params.has("error_code")||
    params.has("gkg_auth")||/\b(?:access_token|refresh_token|error|error_code|type)=(?!&|$)/.test(url.hash);
  return {next:loginDestination(params.get("next")),resume:!authFlow,googleError:params.get("gkg_auth")==="google"};
}

export async function savedSessionState(auth){
  try{
    const {data,error}=await auth.getSession();
    if(error)return error.name==="AuthSessionMissingError"||expired.has(error.code)?"signed-out":"retry";
    return data?.session?.user?.id?"signed-in":"signed-out";
  }catch{return "retry";}
}

export function googleRedirect(origin){
  return new URL(GOOGLE_CALLBACK,origin).href;
}

export async function finishGoogle(requestUrl,exchange){
  const {searchParams}=new URL(requestUrl);
  const failure="/login?gkg_auth=google";
  const code=searchParams.get("code");
  if(!code||code.length>2048||searchParams.has("error")||searchParams.has("error_code"))return failure;
  try{
    const reply=await exchange(code);
    return !reply?.error&&reply?.data?.session?.user?.id?"/perfil":failure;
  }catch{return failure;}
}

export function passkeySupported(env){
  return Boolean(env?.isSecureContext&&env.PublicKeyCredential&&env.navigator?.credentials);
}

export async function listAccountPasskeys(auth){
  const {data,error}=await auth.passkey.list();
  if(error)throw error;
  if(!Array.isArray(data))throw new Error("passkey_list");
  return data;
}

export async function enrollAccountPasskey(auth,signal){
  const keys=await listAccountPasskeys(auth);
  if(keys.length>=PASSKEY_LIMIT)throw Object.assign(new Error("Passkey limit"),{code:"gkg_passkey_limit"});
  signal?.throwIfAborted();
  const {data,error}=await auth.registerPasskey({options:{signal}});
  if(error)throw error;
  if(!data?.id)throw new Error("passkey_register");
  return data;
}

export function passkeyErrorKey(error){
  if(error?.code==="ERROR_CEREMONY_ABORTED"||[error?.name,error?.cause?.name].some(name=>name==="NotAllowedError"||name==="AbortError"))return "cancelled";
  if(["too_many_passkeys","gkg_passkey_limit"].includes(error?.code))return "limit";
  if(error?.code==="gkg_passkey_busy")return "busy";
  if(error?.code==="passkey_disabled")return "disabled";
  if(error?.code==="webauthn_credential_exists"||error?.name==="InvalidStateError"||error?.cause?.name==="InvalidStateError")return "duplicate";
  if(error?.code==="webauthn_credential_not_found")return "missing";
  return "unavailable";
}
