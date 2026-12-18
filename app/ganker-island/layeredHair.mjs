import { shade } from "./wardrobe.mjs";

export function layeredHair(id,h,top,bottom,put,plate){
  const deep=shade(bottom,.71), low=shade(top,.83), gleam=shade(top,1.30);
  const bob=id===5, shag=id===6;
  put(0,h+4.74,-.34,13,3.5,11.6,top);
  put(0,h+6.34,-.85,10.1,.83,9.82,shade(top,1.12));
  const length=bob?9.3:shag?12.0:15.0;
  put(0,h-1.55,-4.22,12.15,length,3.35,bottom);
  for(const s of [-1,1]){
    const tip=h-(bob?4.65:shag?7.0:9.3);
    plate([[s*4.95,h+4.95],[s*6.67,h+3.85],[s*7.10,h-1],[s*7.0,tip+1.1],[s*5.63,tip],[s*5.04,tip+2.55]],4.72,8.1,bottom);
    const fringe=shag?h+.42:h+1.27;
    plate([[s*.19,h+6.15],[s*3.5,h+6.44],[s*6.67,h+3.8],[s*6.4,fringe],[s*4.5,fringe+1.50],[s*2.39,h+4.01]],5.79,2.0,top);
    plate([[s*1.2,h+6.12],[s*3.98,h+5.82],[s*5.2,h+4.43],[s*3.4,h+4.92]],5.94,.29,gleam);
    for(let i=0;i<4;i++){
      const z=-4.05+1.78*i;
      put(s*(6.32+(i%2)*.31),tip+3.3+i*.52,z,.51,3.4+(i%2)*1.65,.67,i%2?shade(bottom,1.21):deep);
    }
    if(!bob){
      put(s*5.3,tip+.69,-3.38,1.4,2.0,3.85,deep);
      put(s*6.5,tip+2.9,-1.17,.8,2.3,3.05,shade(bottom,1.22));
    }
  }
  for(let i=0;i<6;i++){
    const x=(i-2.5)*1.86;
    put(x,h+.15+(i%2)*.27,-5.99,.55,length*.56,.29,i%2?deep:shade(bottom,1.16));
    put(x,h+6.05,-1+(i%2)*.6,.64,.64,6.3,i%2?gleam:low);
  }
}
