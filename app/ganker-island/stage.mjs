import { CABIN_DOOR } from "./cabin.mjs";
import { MIC_POINT } from "./banquetCatalog.mjs";
import { timberLanding } from "./venuePlans.mjs";

export const STAGE = [
  { x0:1.32,x1:12.68,y0:0,y1:2.80,top:.66 },
  { x0:4.92,x1:9.08,y0:2.80,y1:3.25,top:.50 },
  { x0:4.92,x1:9.08,y0:3.25,y1:3.70,top:.33 },
  { x0:4.92,x1:9.08,y0:3.70,y1:4.15,top:.16 },
];
export const THEATER_TOP=3.52;
export const STAGE_TREES=[[2.08,1.04,.61],[11.98,1.03,.57]];
export const inDeck = (u,v,p) => u>=p.x0&&u<=p.x1&&v>=p.y0&&v<=p.y1;
export function stageHeight(x,y){ return STAGE.find((p)=>inDeck(x,y,p))?.top??0; }
export const onPerformanceDeck=(x,y)=>x>=STAGE[0].x0&&x<=STAGE[0].x1&&y<=STAGE[0].y1;
export const STAIR_LANDING=[7.50,3.48];
export function stageViewHeight(x,y){
  if(x>=4.92&&x<=9.08&&y>=2.55&&y<=4.40) return .66*Math.max(0,Math.min(1,(4.40-y)/1.85));
  return stageHeight(x,y);
}
export function roomDoor(room,[x,y]){
  return room==="stage"?Math.abs(x-CABIN_DOOR.center)<1.25*CABIN_DOOR.xScale+.16&&y>7.6:timberLanding(x,y);
}
export const cabinExit=(room,[x,y])=>room==="cabin"&&y>8.04&&Math.abs(x-CABIN_DOOR.center)<.82;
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
const screen={x0:2.91,x1:11.21,y0:0,y1:.71,z0:.82,z1:4.21};
const trussFeet=[.19,13.81].flatMap(x=>[1.75,3.84,6.72].map(y=>({x0:x-.13,x1:x+.13,y0:y-.14,y1:y+.14,z0:0,z1:4.33})));
export const stageObstacles=[screen,...trussFeet];
const lanternFeet=[[1.45,2.55],[3.48,2.55],[10.52,2.53],[12.63,2.57],[4.51,3.14],[9.49,3.14],[4.73,4.23],[9.27,4.23],[4.70,5.43],[9.30,5.43],[4.70,7.10],[9.30,7.10]];
export function stageBlocks(x,y,r,canPerform=true){
  if(!canPerform&&onPerformanceDeck(x,y))return true;
  return STAGE_TREES.some(([a,b,s])=>Math.hypot(x-a,y-b)<r+s*1.30)||
    Math.hypot(x-MIC_POINT[0],y-MIC_POINT[1])<r+.088||
    lanternFeet.some(([a,b])=>Math.hypot(x-a,y-b)<r+.135)||
    stageObstacles.some(o=>Math.hypot(x-Math.max(o.x0,Math.min(o.x1,x)),y-Math.max(o.y0,Math.min(o.y1,y)))<r);
}

const velvet=[[39,12,19],[60,15,24],[87,20,29],[119,23,32],[155,33,39],[182,49,48],[146,31,38],[94,19,28],[59,12,20]];
const molding=[[39,20,22],[93,50,26],[178,105,43],[230,158,68],[114,65,33]];
const roof=[[17,11,18],[24,16,20],[40,24,25],[76,42,25]];
const panels=[[22,15,20],[29,17,22],[41,21,25],[55,26,28]];
const carpet=[[91,13,27],[118,18,33],[137,22,37],[153,25,39],[178,31,42],[193,53,46]];
const gold=[[177,102,46],[236,164,76],[198,118,48]];
const floor=[[41,22,26],[49,27,28],[59,31,31],[71,38,34],[81,42,36]];
const wood=[[83,39,31],[103,49,34],[119,59,38],[138,73,45]];
const select=(p,i)=>p[Math.max(0,Math.min(i,p.length-1))];
const frac=v=>v-Math.floor(v);
export function stageBackWall(u,z) {
  if(z>3.31)return molding[z>3.41?2:0];
  const x=Math.abs(u-7);
  const swag=2.95+.35*Math.cos((u-7)*.76);
  if(z>swag&&z<swag+.042)return molding[2];
  const f=Math.floor(frac(u*3.1+.05*Math.cos(z*1.75))*velvet.length);
  return select(velvet,f-(z<.04?2:0)+(x>4.4?1:0));
}

export function theaterWall(u,z,side){
  if(z>3.36||z<-.69)return molding[z>3.43||z>-.77&&z<-.73?2:z<-.91?0:1];
  if(side===1&&(Math.abs(u-5.74)<.038||Math.abs(u-8.26)<.038))return molding[2];
  const column=frac((u+.15)*.5);
  if(column<.075)return molding[column<.019?1:column<.052?3:2];
  return z>.56?select(velvet,Math.floor(frac(u*3.36+.037*Math.sin(z*1.2))*velvet.length)-2):panels[Math.floor(frac(u*3.5)*3.99)];
}

export function theaterCeiling(x,y){
  const gx=frac(x*1.3),gy=frac(y*.62);
  if(gx<.044||gy<.051)return roof[3];
  return gx<.10||gy<.10?roof[2]:roof[(Math.floor(x*1.3)+Math.floor(y*.62))&1];
}

export function theaterFloor(x,y){
  const across=Math.abs(x-7),edge=2.04;
  if(across>edge)return select(floor,Math.floor(frac(x*3.9)*4)+(frac(y*.92+Math.floor(x*3.9)*.413)<.045?-1:0));
  return velvetCarpet(x,y,edge);
}

function velvetCarpet(x,y,edge){
  const span=edge-Math.abs(x-7),fiber=(Math.floor(x*52)+Math.floor(y*39))&7;
  if(span>.036&&span<.064||span>.160&&span<.18)return gold[fiber%3];
  if(span>.077&&span<.152){const sig=frac(y*4.72);return sig<.33?gold[2]:sig<.48?gold[1]:carpet[0];}
  return select(carpet,(fiber>5?1:0)+(Math.sin(y*.55)*Math.cos((x-7)*.95)>.26?3:2)+(span<.26?-1:0));
}

export function theaterDeckTop(deck,x,y){
  if(deck.y0>=2.8||Math.abs(x-7)<2.09||y>2.48)return velvetCarpet(x,y,deck.y0>=2.8?2.08:5.68);
  return wood[Math.floor(frac(x*3.2)*3.99)];
}

export function theaterDeckFace(x,delta,top){
  if(delta<.024||delta>.117&&delta<.137)return gold[delta<.02?1:0];
  if(top>.64&&Math.abs(x-7)>2.08){
    return frac(x*2.9)<.14?molding[1]:panels[Math.floor(frac(x*2.9)*3.9)];
  }
  return select(carpet,delta<.064?3:delta<.10?2:delta<.16?1:0);
}
