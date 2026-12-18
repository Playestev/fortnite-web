import { encodeOutfit, outfitSize } from "./outfitPixels.mjs";

export const patterns=["solid","horizontal","vertical","checks","split","denim","panelled","floral","tweed","ribbed","satin","leather","linen"];
export const motifColors=[".","1","2","3"];
const hex=/^#[0-9a-f]{6}$/i;
const rgb=(hex)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v*(1-t)+b[i]*t));
export function makeGarmentTexture(kind,spec){
  if(!Object.hasOwn(outfitSize,kind)||!spec?.matches||!patterns.includes(spec.pattern)||
    ![spec.base,spec.secondary,spec.trim,spec.mark].every(v=>typeof v==="string"&&hex.test(v)))return null;
  const [w,h]=outfitSize[kind],rgba=new Uint8ClampedArray(w*h*4);
  const [base,secondary,trim,mark]=[spec.base,spec.secondary,spec.trim,spec.mark].map(rgb);
  const rows=Array.isArray(spec.motif)&&spec.motif.length===8&&spec.motif.every(r=>typeof r==="string"&&/^[.123]{8}$/.test(r))?spec.motif:null;
  const shadow=base.map(v=>v*.72),light=mix(base,[255,255,255],.22),palette=[null,mark,trim,secondary];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const edge=x<2||x>=w-2,hem=y>=h-2,p=spec.pattern;
    let c=base;
    if((p==="horizontal"&&y%7<2)||(p==="vertical"&&x%6<2)||(p==="checks"&&(Math.floor(x/4)+Math.floor(y/4))%2===1)||
        (p==="split"&&x>=w/2)||(p==="panelled"&&(edge||(kind==="fx"&&x>w*.59&&y>h*.47))))c=secondary;
    if(p==="denim"&&(x*23+y*17)%9<2)c=mix(base,secondary,.27);
    if(p==="floral"){
      const u=(x+(Math.floor(y/7)%2)*4)%8,v=y%7;
      if((u===3||u===4)&&v===2)c=mix(base,trim,.90);
      else if(Math.abs(u-3)+Math.abs(v-2)<3)c=mix(base,secondary,.63);
      else if(u===5&&v===5)c=mix(base,secondary,.31);
    }
    if(p==="tweed"){
      const herring=(x*7+y*5+(y%2)*2)%9;
      c=herring===0?mix(base,trim,.34):herring<4?mix(base,secondary,.42):base;
    }
    if(p==="ribbed"&&x%3!==1)c=mix(base,x%3===0?secondary:trim,x%3===0?.51:.29);
    if(p==="satin"){
      const glow=Math.max(0,1-Math.abs(x-(w*.43+(y%10)*.23))/(w*.43));
      c=mix(base,trim,.28*glow);
    }
    if(p==="leather"){
      if(x===Math.floor(w*.27)||x===Math.floor(w*.27)+1)c=mix(base,secondary,.46);
      if(y%7===5&&(x+y)%6<2)c=mix(c,trim,.14);
    }
    if(p==="linen"&&((x*13+y*7)%17<4))c=mix(base,secondary,.32);
    if(edge||hem)c=mix(c,shadow,.36);
    if(kind==="tx"&&((y<3&&Math.abs(x-(w-1)/2)<4-y)||(hem&&y===h-1)))c=mix(c,trim,.58);
    if(kind==="px"&&((y===1)||(x%10===2&&y>4&&y< h-3)))c=mix(c,y===1?trim:light,.42);
    if(kind==="fx"){
      if(y>=h-2)c=trim;
      if(y>2&&y<7&&x>=7&&x<=12&&y%2===0)c=mix(c,trim,.60);
    }
    const mx=x-Math.floor((w-8)/2),my=y-(kind==="fx"?1:kind==="px"?6:5);
    if(rows&&mx>=0&&mx<8&&my>=0&&my<8&&(kind!=="fx"||y<h-2))c=palette[+rows[my][mx]]??c;
    rgba.set([...c,255],(y*w+x)*4);
  }
  return encodeOutfit(kind,rgba);
}
