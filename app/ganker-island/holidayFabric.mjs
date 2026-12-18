import {encodeOutfit,outfitSize} from "./outfitPixels.mjs";

const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v*(1-t)+b[i]*t));
const cream=rgb("#fff0db"),pine=rgb("#1f6248"),berry=rgb("#cd3047"),gold=rgb("#edbd60"),ink=rgb("#231d28");
const deer=[
  "A.A......A.A",".AA......AA.","..AA....AA..","...A....A...",
  ".B.BBBBBB.B.",".BBCCCCCCBB.","..CCKCCKCC..","..CCCCCCCC..",
  "...CWWWWC...","...WWRRWW...","....WWWW....",".....WW.....",
];
const canes=[
  "..RR....RR..",".WRWW..WWRW.","RR..W..W..RR","W...R..R...W",
  "....WWWW....",".....RR.....","....WRRW....","...RW..WR...",
  "..WR....RW..",".RW......WR.",
];
const cross=(x,y,rad=2)=>x===0&&Math.abs(y)<=rad||y===0&&Math.abs(x)<=rad;

export function makeHolidayFabric(slot,item){
  const [w,h]=outfitSize[slot];
  const rgba=new Uint8ClampedArray(w*h*4),base=rgb(item.base),secondary=rgb(item.secondary),trim=rgb(item.trim);
  const p=item.holidayPattern,top=slot==="tx",shoe=slot==="fx";
  const colors={A:gold,B:secondary,C:rgb("#c79768"),K:ink,W:cream,R:berry};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const mid=x-(w-1)/2,grain=((x*13+y*31)%11)<3;
    let c=grain?mix(base,secondary,.13):base;
    if(p==="forest"){
      const u=(x+Math.floor(y/8)%2*4)%9-4,v=y%8;
      if(v>=1&&v<=4&&Math.abs(u)<=Math.floor(v*.65))c=u<0?pine:mix(pine,cream,.24);
      else if(v===5&&u===0)c=berry;
      else if((v===1&&u===3)||(v===6&&u===-3))c=berry;
      else if((x+y*3)%17===0)c=gold;
      if(y<2||y>=h-3)c=trim;
    }else if(p==="nordic"){
      const yy=y%12;
      if([1,2,9,10].includes(yy))c=(x+y)%3===1?cream:trim;
      else if(yy===3||yy===8)c=mix(base,secondary,.68);
      else if(yy>=4&&yy<=7){
        const u=x%8-3,v=yy-5;
        if(cross(u,v)||Math.abs(u)===1&&Math.abs(v)===1)c=cream;
        else if((x+2*y)%9===0)c=gold;
      }
    }else if(p==="santa"){
      const belt=top&&y>=h-7&&y<h-3,placket=top&&Math.abs(mid)<1.6;
      if(y>=h-2||placket)c=cream;
      if(belt){
        const buckle=Math.abs(mid)<3.8;
        c=buckle&&(y===h-7||y===h-4||Math.abs(mid)>2.4)?gold:ink;
      }
      if(top&&y<4&&Math.abs(mid)<5-y)c=cream;
      if(!top&&item.cut===1&&y>=h-3)c=cream;
    }else if(p==="candy"&&top){
      if(y<4||y>=h-3)c=y%2?trim:secondary;
      const mark=canes[y-6]?.[x-6];
      if(mark==="R")c=rgb("#e87278");
      if(mark==="W")c=cream;
    }else if((p==="deer"||p==="nightdeer")&&top){
      const mark=deer[y-6]?.[x-6];
      if(colors[mark])c=colors[mark];
      if(p==="nightdeer"){
        if((x<5||x>w-6)&&cross(x%5-2,(y+2)%7-3,1))c=cream;
        if(y===4&&x>=8&&x<=12)c=berry;
        if(y===5&&x>=7&&x<=13)c=cream;
      }
      if(y>=h-3&&y%2===1)c=trim;
    }else if(p==="tartan"||p==="snowplaid"){
      const xx=(x+w)%8,yy=y%8;
      if(xx<=1||yy<=1)c=secondary;
      if(xx===4||yy===4)c=mix(c,trim,.56);
      if(xx===4&&yy===4)c=mix(trim,cream,.36);
      if(p==="snowplaid"&&cross(xx-6,yy-6,1))c=cream;
    }else if(p==="party"){
      const u=(x+(Math.floor(y/7)%2)*3)%8-4,v=y%7;
      if(v===2&&Math.abs(u)<=1)c=berry;
      else if(v===1&&u===0)c=gold;
      else if(v===5&&Math.abs(u)===2)c=cream;
      else if(v>=4&&u===0)c=mix(pine,gold,.34);
      if(top&&y<10&&Math.abs(mid)<Math.max(1.1,4-y*.44))c=y>4&&Math.abs(mid)<1?berry:cream;
      if(top&&y>=11&&y%6===1&&Math.abs(mid)<1)c=gold;
    }else if(p==="buckles"||p==="slipper"){
      if(shoe&&y>=h-2)c=cream;
      else if(y===3||x===1||x>=w-2)c=secondary;
      if(p==="buckles"&&y>=4&&y<=6&&Math.abs(mid)<4)c=(y===5&&Math.abs(mid)<2.5)?ink:gold;
      if(p==="slipper"&&cross(Math.round(mid),y-5,1))c=trim;
    }else{
      if(x%3===0)c=mix(base,secondary,.29);
      if(y<2||y>=h-2)c=mix(c,trim,.63);
    }
    if((x===0||x===w-1)&&!shoe)c=mix(c,ink,.10);
    rgba.set([...c,255],(y*w+x)*4);
  }
  return encodeOutfit(slot,rgba);
}
