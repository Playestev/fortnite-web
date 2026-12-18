const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
export const outfitSize={tx:[24,24],px:[20,28],fx:[20,12]};
export function validOutfit(key,value){
  const [w,h]=outfitSize[key];
  return typeof value==="string"&&value.length===2*w*h&&/^[A-Za-z0-9_-]+$/.test(value);
}
export function encodeOutfit(key,rgba){
  const [w,h]=outfitSize[key];
  let result="";
  for(let i=0;i<w*h*4;i+=4){
    const n=(Math.round(rgba[i]/17)<<8)|(Math.round(rgba[i+1]/17)<<4)|Math.round(rgba[i+2]/17);
    result+=alphabet[n>>6]+alphabet[n&63];
  }
  return result;
}
const cache=new Map();
export function outfitTexture(key,value){
  if(!validOutfit(key,value))return null;
  const id=key+value;
  if(cache.has(id))return cache.get(id);
  const [w,h]=outfitSize[key],rgb=new Uint8Array(w*h*3),sum=[0,0,0];
  for(let i=0;i<w*h;i++){
    const n=(alphabet.indexOf(value[i*2])<<6)|alphabet.indexOf(value[i*2+1]);
    for(let j=0;j<3;j++){const c=((n>>(8-j*4))&15)*17;rgb[i*3+j]=c;sum[j]+=c;}
  }
  const texture={w,h,rgb,base:"#"+sum.map(v=>Math.round(v/(w*h)).toString(16).padStart(2,"0")).join("")};
  if(cache.size>=96)cache.delete(cache.keys().next().value);
  cache.set(id,texture);
  return texture;
}
