import { CABIN_DOOR } from "./cabin.mjs";

export const STAGE = [
  { x0:2.6,x1:11.4,y0:0,y1:2.8,top:.66 },
  { x0:5.35,x1:8.65,y0:2.8,y1:3.25,top:.50 },
  { x0:5.35,x1:8.65,y0:3.25,y1:3.70,top:.33 },
  { x0:5.35,x1:8.65,y0:3.70,y1:4.15,top:.16 },
];
export const inDeck = (u,v,p) => u>=p.x0&&u<=p.x1&&v>=p.y0&&v<=p.y1;
export function stageHeight(x,y){ return STAGE.find((p)=>inDeck(x,y,p))?.top??0; }
export function stageViewHeight(x,y){
  if(x>=5.35&&x<=8.65&&y>=2.55&&y<=4.40) return .66*Math.max(0,Math.min(1,(4.40-y)/1.85));
  return stageHeight(x,y);
}
export function roomDoor(room,[x,y]){
  return Math.abs(x-CABIN_DOOR.center)<1.25*CABIN_DOOR.xScale+.16 && (room==="stage"?y>7.6:y<1.4);
}
export function nearDeckFaces(x,y,dx,dy,depth) {
  const faces=[];
  for(const p of STAGE){
    const tx=dx?[(p.x0-x)/dx,(p.x1-x)/dx]:[-Infinity,Infinity];
    const ty=dy?[(p.y0-y)/dy,(p.y1-y)/dy]:[-Infinity,Infinity];
    if ((!dx&&(x<p.x0||x>p.x1))||(!dy&&(y<p.y0||y>p.y1))) continue;
    const entry=Math.max(Math.min(...tx),Math.min(...ty));
    const exit=Math.min(Math.max(...tx),Math.max(...ty));
    if(entry>.03&&entry<exit&&entry<depth) faces.push({depth:entry,u:x+dx*entry,top:p.top});
  }
  return faces;
}
const bezel=[23,25,31], frame=[44,76,71], black=[12,23,29], teal=[84,225,195], blue=[45,111,139], dim=[28,57,77], red=[219,79,71], fold=[116,44,52], shadow=[72,28,37];
export function stageBackWall(u,z) {
  const x=Math.abs(u-7);
  if(x>4.35||z<.80||z>1.66) return null;
  if(x>3.18){
    const pleat=(u*9)%1;
    return pleat<.26?shadow:pleat<.52?red:fold;
  }
  if(x>3.08||z<.85||z>1.61) return bezel;
  if(x>3.02||z<.88||z>1.58) return frame;
  if(x<.19&&(z>1.16&&z<1.39)||x<.37&&Math.abs(z-1.27)<.045) return teal;
  if(x<1.9&&Math.abs(z-1.06)<.025) return blue;
  if(x<1.35&&Math.abs(z-.99)<.018) return dim;
  return z>1.52&&x>2.6?blue:black;
}
