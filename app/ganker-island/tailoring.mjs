import { shade } from "./wardrobe.mjs";

export function tailorTop(item,sw,shoulder,hip,put,plate){
  if(!item?.detail)return;
  const d=item.detail,base=item.base,trim=item.trim,inside=item.secondary;
  const mid=shade(base,.73),highlight=shade(base,1.22);
  const x=sw/2,y=shoulder;
  const jacket=["hoodjacket","work","blazer","open","varsity","tie","biker","hoodbiker"].includes(d);
  const hood=d==="hood"||d==="hoodjacket"||d==="hoodbiker";
  const inner=d==="hoodjacket"||d==="hoodbiker"?inside:base;
  if(jacket){
    plate([[-2.8,y-.15],[2.8,y-.15],[2.13,hip+.45],[-1.93,hip+.45]],3.92,.23,inside);
    for(const s of [-1,1]){
      const wing=(d==="blazer"||d==="biker"||d==="hoodbiker")?4.6:3.60;
      plate([[s*2.05,y-.35],[s*wing,y-3.25],[s*2.93,y-5.8],
        [s*(d==="blazer"?1.11:1.70),y-9.4]],4.06,.37,highlight);
      put(s*2.03,(hip+y)/2-.65,4.06,.38,y-hip-3,.19,mid);
      if(d==="work"||d==="hoodjacket"||d==="varsity"){
        put(s*(x*.65),y-4.55,4.04,2.65,2.20,.48,mid);
        put(s*(x*.65),y-3.65,4.35,2.85,.67,.24,highlight);
        put(s*(x*.65),y-4.13,4.43,.39,.45,.20,trim);
      }
      if(d==="work"||d==="tie"||d==="open"||d==="biker"||d==="hoodbiker"){
        plate([[s*3.42,hip+2.2],[s*5.67,hip+3.35],[s*5.72,hip+4.1],[s*3.36,hip+2.85]],4.15,.22,mid);
      }
    }
    if(d==="biker"||d==="hoodbiker"){
      plate([[-2.4,hip+1],[-1.96,hip+1],[1.70,y-1.6],[1.24,y-1.6]],4.24,.25,trim);
      put(-.33,y-7.4,4.45,.70,.95,.22,trim);
    }
    if(d==="tie"){
      plate([[-1.2,y-.2],[1.2,y-.2],[.43,y-2],[-.43,y-2]],4.22,.28,"#e5decf");
      plate([[-.44,y-1.43],[.44,y-1.43],[.54,y-5.24],[0,y-5.82],[-.54,y-5.24]],4.44,.29,trim);
    }
    if(d==="varsity"){
      for(let i=0;i<3;i++)put(.65,y-4.1-i*2.45,4.22,.45,.46,.22,trim);
      put(-4.65,y-3.15,4.44,1.05,1.75,.18,trim);
    }
  }
  if(d==="shirt"||d==="polo"){
    const length=d==="shirt"?Math.max(2,y-hip-2.2):3.3;
    put(0,y-.7-length/2,3.94,.93,length,.38,mid);
    for(let i=0;i<Math.floor(length/1.7);i++)put(.04,y-2-i*1.7,4.23,.39,.42,.18,trim);
    for(const s of [-1,1])plate([[s*.43,y+.16],[s*2.73,y+.04],[s*2.55,y-1.61],
      [s*1.05,y-1.08]],4.13,.37,highlight);
    if(d==="shirt")put(-x*.55,y-4.1,3.96,2.35,2.15,.39,mid);
  }
  if(hood){
    put(0,y+.58,-2.78,7.0,3.60,3.43,inner);
    put(0,y+1.29,-4.30,5.6,2.45,.80,shade(inner,.82));
    for(const s of [-1,1]){
      put(s*2.81,y-.22,2.02,1.22,1.68,3.31,inner);
      put(s*1.75,y-2.57,4.02,.42,3.50,.28,trim);
      put(s*1.75,y-4.16,4.16,.61,.53,.31,trim);
    }
    if(d==="hood"){
      plate([[-3.25,hip+1.1],[3.25,hip+1.1],[2.27,hip+3.18],[-2.27,hip+3.18]],4.0,.38,mid);
    }
  }
  if(d==="crew"||hood||d==="varsity"||d==="tie")put(0,hip+.41,.04,sw*.83,.93,7.55,mid);
}
