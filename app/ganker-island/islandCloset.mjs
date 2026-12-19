import { cleanWardrobe } from "./wardrobe.mjs";
import { emptyOutfitSlots,OUTFIT_LIMIT,outfitStorageKey,readOutfitSlots } from "./savedOutfits.mjs";

export const avatarStorageKey=id=>`gkg-island-avatar-v1:${id??"guest"}`;
export const pendingAvatarKey=id=>`gkg-island-avatar-pending-v1:${id}`;
export function cachedAvatar(storage,key){
  try{
    const raw=storage?.getItem(key);
    return raw?cleanWardrobe(JSON.parse(raw)):null;
  }catch{return null;}
}
export function normalizeClosetOutfits(value){
  if(!Array.isArray(value))return emptyOutfitSlots();
  return Array.from({length:OUTFIT_LIMIT},(_,i)=>{
    const look=cleanWardrobe(value[i]);return look.body?look:null;
  });
}
export function cacheClosetOutfits(storage,myId,data){
  if(Array.isArray(data?.outfits)){
    const slots=normalizeClosetOutfits(data.outfits);
    try{storage?.setItem(outfitStorageKey(myId),JSON.stringify(slots));}catch{}
    return slots;
  }
  return null;
}
export async function closetRequest(supabase,action,{look=null,slot=null,outfits=null}={}){
  if(!supabase)return null;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4100);
  try{
    const {data,error}=await supabase.rpc("ganker_island_closet",{p_action:action,p_look:look,p_slot:slot,p_outfits:outfits}).abortSignal(controller.signal);
    if(error||!data||typeof data.status!=="string")return null;
    return data;
  }catch{return null;}finally{clearTimeout(timer);}
}
export async function openAccountCloset(supabase,storage,myId){
  const data=await closetRequest(supabase,"read");
  if(data?.status!=="ok")return null;
  let legacyOutfits=emptyOutfitSlots();
  try{legacyOutfits=readOutfitSlots(storage,outfitStorageKey(myId));}catch{}
  const local=cachedAvatar(storage,avatarStorageKey(myId));
  const initial=!data.look?(local?.body?local:data.legacyLook):null;
  const importOutfits=!data.imported&&legacyOutfits.some(Boolean);
  if(initial||importOutfits){
    const seeded=await closetRequest(supabase,"seed",{look:initial,outfits:importOutfits?legacyOutfits:null});
    if(seeded?.status==="ok")return seeded;
    // A failed import must not replace the only copy of any local outfit.
    return {...data,look:data.look??initial,outfits:null};
  }
  return data;
}
