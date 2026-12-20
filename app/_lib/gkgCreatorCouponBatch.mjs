import {MAX_COUPON,UUID,couponAvailability,isSensitiveReference} from "./gkgCouponRules.mjs";

export const CREATOR_BATCH_LIMIT=50;
export const CREATOR_COUPONS_PER_PERSON=5;
export const CREATOR_PAGE_SIZE=24;
export const REDACTED="[dato omitido]";
const control=/[\p{Cc}\p{Cf}]/gu;
const literal=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
const legacyLabels=new Set(["cliente de ganker games","usuario de ganker games","referencia anónima","referencia anonima","anonymous review"]);

export const trimSearch=value=>typeof value==="string"?value.replace(control," ").trim().slice(0,96):"";
export const validEntryId=value=>typeof value==="string"&&/^[\w-]{1,70}$/.test(value);
export function normalizeBatch(body){
  if(!body||!Array.isArray(body.owner_ids)||!body.owner_ids.length||body.owner_ids.length>CREATOR_BATCH_LIMIT||
    typeof body.request_id!=="string"||!UUID.test(body.request_id)||
    body.owner_ids.some(id=>typeof id!=="string"||!UUID.test(id)))return {error:"invalid"};
  if(Object.hasOwn(body,"amounts")&&Object.hasOwn(body,"amount"))return {error:"invalid"};
  const amounts=Object.hasOwn(body,"amounts")?body.amounts:[body.amount];
  if(!Array.isArray(amounts)||amounts.length<1||amounts.length>CREATOR_COUPONS_PER_PERSON)return {error:"coupon_count"};
  if(!amounts.every(amount=>Number.isSafeInteger(amount)&&amount>=1&&amount<=MAX_COUPON))return {error:"amount"};
  const recipients=[...new Set(body.owner_ids.map(id=>id.toLowerCase()))].sort();
  return {recipients,amounts:[...amounts],request:body.request_id.toLowerCase()};
}

export const historyStatus=c=>c.archived_at?"archived":couponAvailability(c);

export function safeAvatar(value,supabaseUrl,siteOrigin){
  if(typeof value!=="string"||value.length>1500||/[\x00-\x20\\]/.test(value))return null;
  if(value.startsWith("/")&&!value.startsWith("//"))return value;
  try{
    const url=new URL(value),allowed=new Set([siteOrigin]);
    if(supabaseUrl)allowed.add(new URL(supabaseUrl).origin);
    if(url.protocol!=="https:"||url.username||url.password||!allowed.has(url.origin))return null;
    return url.href;
  }catch{return null;}
}

const hardIdentifiers=[
  /(?:https?:\/\/|www\.)[^\s<>]+/giu,
  /[\p{L}\p{N}.!#$%&'*+/=?^_`{|}~-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/giu,
  /(?<![\p{L}\p{N}])@[\p{L}\p{N}_.-]{2,}/gu,
  /(?:\+?\d[\s.()\-]*){8,}/gu,
  /\b(?:calle|avenida|domicilio|colonia)\b[^.!?\n]{0,40}\d{2,}/giu,
];

// The public draft contains at most the source review with identifying spans
// removed. The original remains unchanged for moderation and audit.
export function anonymousDraft(value,identities=[]){
  if(typeof value!=="string"||value.trim().length>2000)return "";
  let text=value.replace(/\r\n?/g,"\n").replace(/[\x00-\x08\x0b-\x1f\x7f\p{Cf}]/gu,"").trim();
  for(const expression of hardIdentifiers)text=text.replace(expression,match=>REDACTED+(match.match(/\s+$/u)?.[0]??""));
  const names=[...new Set(identities.filter(v=>typeof v==="string").map(v=>v.trim()).filter(v=>v.length>=3&&v.length<=160&&!legacyLabels.has(v.toLowerCase())))].sort((a,b)=>b.length-a.length);
  for(const name of names){
    const pattern=new RegExp(`(?<![\\p{L}\\p{N}_])${literal(name)}(?![\\p{L}\\p{N}_])`,"giu");
    text=text.replace(pattern,REDACTED);
  }
  return text.length<=2000?text:"";
}

export function isPublicReviewText(value){
  if(typeof value!=="string"||!value.trim()||value.length>2000||isSensitiveReference(value))return false;
  if((value.replaceAll(REDACTED,"").match(/\p{L}/gu)?.length??0)<3)return false;
  return hardIdentifiers.every(pattern=>!new RegExp(pattern.source,pattern.flags.replace("g","")).test(value));
}

export function isRedactionOnly(base,submitted){
  if(typeof base!=="string"||typeof submitted!=="string"||!isPublicReviewText(submitted))return false;
  const original=base.trim(),next=submitted.trim();
  if(next===original)return true;
  const pieces=next.split(REDACTED);
  if(pieces.length<2||pieces.length>25||!original.startsWith(pieces[0])||!original.endsWith(pieces.at(-1)))return false;
  let cursor=pieces[0].length;
  const last=original.length-pieces.at(-1).length;
  if(cursor>last)return false;
  // Prefix/suffix anchored. Interior fragments may only occur in the same order;
  // using indexOf avoids backtracking on long repetitive text.
  for(let i=1;i<pieces.length-1;i++){
    const at=original.indexOf(pieces[i],cursor);
    if(at===-1||at+pieces[i].length>last)return false;
    cursor=at+pieces[i].length;
  }
  return cursor<=last;
}

export const isAnonymousLabel=value=>typeof value!=="string"||!value.trim()||legacyLabels.has(value.trim().toLowerCase());
