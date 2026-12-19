import { giftGround } from "./fiestaCatalog.mjs";
import { timberHeight } from "./venuePlans.mjs";

export const cabinBodyRadius=.19;
export const cabinFloor=(x,y,r=cabinBodyRadius)=>Math.max(giftGround(x,y,r),timberHeight(x,y));
const gravity=12.1,jumpSpeed=4.28;
export const readyCabinBody=()=>({feet:0,vz:0,air:false});

// Use world-space feet for the sweep, then land on the actual box underneath.
// Leaving the edge of a package transitions into a fall, not a floor snap.
export function flyCabin(body,point,dt,jump=false){
  const floor=cabinFloor(...point,cabinBodyRadius);
  if(!body.air){
    if(!jump&&body.feet<=floor+.026)return {feet:floor,vz:0,air:false};
    body={feet:Math.max(body.feet,floor),vz:jump?jumpSpeed:0,air:true};
  }
  return {feet:Math.max(0,body.feet+body.vz*dt-gravity*.5*dt*dt),vz:body.vz-gravity*dt,air:true};
}
export function landCabin(body,point){
  const floor=cabinFloor(...point,cabinBodyRadius);
  if(body.vz<=0&&body.feet<=floor+.013)return {feet:floor,vz:0,air:false};
  return {...body,air:true};
}
