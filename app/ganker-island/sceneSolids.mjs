import { CABIN_DOOR } from "./cabin.mjs";
import { STAGE,stageObstacles,stageHeight } from "./stage.mjs";
import { stageFurniture } from "./banquetCatalog.mjs";
import { PAINTINGS,STICKS,TREE,cabinGifts,PINATA,PINATA_RADIUS } from "./fiestaCatalog.mjs";
import { hearthCenter } from "./holidayHearth.mjs";
import { DISCORD_SIGN as sign,STAIR_RAILS,TICKET_STAND as t,TIMBER_STEPS } from "./venuePlans.mjs";

const x=CABIN_DOOR.center,h=hearthCenter("cabin");
const box=(x0,x1,y0,y1,z0,z1)=>({x0,x1,y0,y1,z0,z1});
export const cabinThresholds=[box(x-1.49,x+1.49,8.57,9,0,2.66),
  box(sign.x-sign.half,sign.x+sign.half,sign.y-.28,sign.y+.28,0,sign.height),...STAIR_RAILS];
export const stageThreshold=box(x-1.47,x+1.47,8.58,9,0,2.63);
const fireplace=[box(0,.82,h-1.39,h+1.39,0,1.46),box(0,.49,h-.94,h+.94,1.46,3.55)];
const paintings=PAINTINGS.map(({x,y,z,yaw})=>{
  const a=Math.abs(Math.cos(yaw))*.42+Math.abs(Math.sin(yaw))*.14,b=Math.abs(Math.sin(yaw))*.42+Math.abs(Math.cos(yaw))*.14;
  return box(x-a,x+a,y-b,y+b,z-.49,z+.49);
});
const giftBoxes=cabinGifts.map(o=>{
  const a=Math.abs(o.ux)*o.halfW+Math.abs(o.uy)*o.halfD,b=Math.abs(o.uy)*o.halfW+Math.abs(o.ux)*o.halfD;
  return box(o.x-a,o.x+a,o.y-b,o.y+b,o.z,o.top+.06);
});
const cabinBlocks=[...cabinThresholds,...TIMBER_STEPS.map(o=>({...o,z0:0,z1:o.top})),...fireplace,...paintings,...giftBoxes,box(STICKS[0]-.39,STICKS[0]+.39,STICKS[1]-.39,STICKS[1]+.39,0,1.79)];
const dispenser=box(t.x-t.width/2-.108,t.x+t.width/2+.042,t.y-t.length/2-.06,t.y+t.length/2+.06,0,t.height);
const stageBlocks=[...stageFurniture,...stageObstacles,stageThreshold,dispenser,...STAGE.map(o=>({...o,z0:0,z1:o.top}))];

export function thresholdBlocks(room,x,y,r){
  return (room==="stage"?[stageThreshold,dispenser]:cabinThresholds).some(o=>Math.hypot(x-Math.max(o.x0,Math.min(x,o.x1)),y-Math.max(o.y0,Math.min(y,o.y1)))<r);
}

const sphereContact=(x,y,vx,vy,p,r)=>{
  const dx=p[0]-x,dy=p[1]-y,along=dx*vx+dy*vy,across=dx*vy-dy*vx;
  if(along<=0||Math.abs(across)>=r)return Infinity;
  return Math.max(0,along-Math.sqrt(r*r-across*across));
};

// Sweep a lens with room for its near plane. When starting inside an expanded
// collider, allow only motion away from its center (e.g. close to a wall).
export function clearLensFraction([x,y],vx,vy,room,h,limit,pinata=true,bodies=[]){
  const padding=.13;
  for(const o of room==="stage"?stageBlocks:cabinBlocks){
    if(o.z0>h+padding||o.z1<h-padding)continue;
    const x0=o.x0-padding,x1=o.x1+padding,y0=o.y0-padding,y1=o.y1+padding;
    const inside=x>x0&&x<x1&&y>y0&&y<y1;
    if(inside&&(x-(x0+x1)/2)*vx+(y-(y0+y1)/2)*vy>0)continue;
    if(!vx&&(x<x0||x>x1)||!vy&&(y<y0||y>y1))continue;
    const sx=vx?[(x0-x)/vx,(x1-x)/vx]:[-Infinity,Infinity],sy=vy?[(y0-y)/vy,(y1-y)/vy]:[-Infinity,Infinity];
    const start=Math.max(Math.min(...sx),Math.min(...sy),0),end=Math.min(Math.max(...sx),Math.max(...sy));
    if(end>start&&start<limit)limit=Math.max(0,start-.045);
  }
  if(room==="cabin"){
    const treeR=h<.95?1.56:h<1.55?1.42:h<2.22?1.22:.93;
    const tree=sphereContact(x,y,vx,vy,TREE,treeR+padding);
    if(tree<limit)limit=Math.max(0,tree-.035);
    if(pinata&&h<1.93){const hit=sphereContact(x,y,vx,vy,PINATA,PINATA_RADIUS+padding);if(hit<limit)limit=Math.max(0,hit-.035);}
  }
  for(const actor of bodies){
    const floor=room==="stage"?stageHeight(...actor.point):0;
    if(h>floor+1.60||h<floor-.12)continue;
    const hit=sphereContact(x,y,vx,vy,actor.point,(actor.radius??.23)+padding);
    if(hit<limit)limit=Math.max(0,hit-.035);
  }
  return limit;
}
