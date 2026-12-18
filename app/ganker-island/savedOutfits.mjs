import { cleanWardrobe } from "./wardrobe.mjs";

export const OUTFIT_LIMIT=5;
const garmentFields=["t","p","f","tx","px","fx","ct","cp","cf","tc","pc","fc","cm",
  "er","es","ec","nk","bg","wr","rg","hd","jc","ac","yc","holiday","htc","hpc","hfc"];
export const outfitStorageKey=(accountId)=>"gkg-island-outfits-v1:"+(accountId??"guest");
export const emptyOutfitSlots=()=>Array(OUTFIT_LIMIT).fill(null);
const snapshot=(look)=>{
  const clean=cleanWardrobe(look);
  return clean.body?clean:null;
};

export function readOutfitSlots(storage,key){
  const raw=storage.getItem(key);
  if(!raw)return emptyOutfitSlots();
  const data=JSON.parse(raw);
  if(!Array.isArray(data))throw new TypeError("Unrecognized outfits format");
  return Array.from({length:OUTFIT_LIMIT},(_,i)=>snapshot(data[i]));
}

export function storeOutfit(storage,key,look){
  const preset=snapshot(look),slots=readOutfitSlots(storage,key);
  const index=slots.indexOf(null);
  if(!preset||index===-1)return {slots,index:-1};
  slots[index]=preset;
  storage.setItem(key,JSON.stringify(slots));
  return {slots,index};
}

export function removeOutfit(storage,key,index,expected){
  const slots=readOutfitSlots(storage,key);
  // Do not delete a different outfit if another tab changed this slot.
  if(!slots[index]||JSON.stringify(slots[index])!==JSON.stringify(expected))return {slots,removed:false};
  slots[index]=null;
  storage.setItem(key,JSON.stringify(slots));
  return {slots,removed:true};
}

export function equipOutfit(draft,saved){
  const base=cleanWardrobe(draft),preset=snapshot(saved);
  if(!preset)return base;
  // The complete snapshot lets an empty editor recover the same character.
  // When the body already matches, only replace its clothes and accessories.
  if(base.body!==preset.body)return preset;
  for(const field of garmentFields){
    if(Object.hasOwn(preset,field))base[field]=preset[field];
    else delete base[field];
  }
  return cleanWardrobe(base);
}
