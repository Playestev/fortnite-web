import { SIZE } from "./island.mjs";
import { inDeck, nearDeckFaces, STAGE, stageBlocks,stageHeight,stageObstacles } from "./stage.mjs";
import { boxColumns,fiestaBlocks,fiestaOccluders,fiestaOccludes,PINATA,PINATA_RADIUS,TREE_FOOT_RADIUS } from "./fiestaCatalog.mjs";
import { stageExtraBlocks,stageFurniture } from "./banquetCatalog.mjs";
import { hearthBlocked,hearthColumn,hearthSolid } from "./holidayHearth.mjs";
import {clearLensFraction,thresholdBlocks} from "./sceneSolids.mjs";
import {timberHeight} from "./venuePlans.mjs";
const stagePhysical=[...stageFurniture,...stageObstacles];

export const CAMERA_PLANE = .73;
export const NEAR = .32;
export const cameraAngle = -Math.PI / 2;
export const CABIN_TREE = [7,4.5];
export const CABIN_TREE_SIZE = { height:4.12, width:3.28, trunkClearance:TREE_FOOT_RADIUS };
export const clampPitch = (pitch) => Math.max(-.52, Math.min(.60, pitch));
export const horizonAt = (height, pitch) => height * (.48 + Math.tan(clampPitch(pitch)) * .68);

export function wallHit(x, y, dx, dy) {
  const tx = dx === 0 ? Infinity : ((dx > 0 ? SIZE[0] : 0) - x) / dx;
  const ty = dy === 0 ? Infinity : ((dy > 0 ? SIZE[1] : 0) - y) / dy;
  return tx < ty ? { distance: tx, across: y + dy * tx, side: 0 } : { distance: ty, across: x + dx * ty, side: 1 };
}
export function project(position, camera, angle, plane=CAMERA_PLANE) {
  const dx = position[0] - camera[0], dy = position[1] - camera[1];
  const forward = Math.cos(angle), side = Math.sin(angle);
  const depth = dx * forward + dy * side;
  if (depth < NEAR) return null;
  const lateral = -dx * side + dy * forward;
  const center = .5 + lateral / (depth * plane * 2);
  if (center < -.3 || center > 1.3) return null;
  return { center, depth };
}
export function relativeStep(position, angle, direction) {
  const target = angle + direction * Math.PI / 2;
  const dx = Math.cos(target), dy = Math.sin(target);
  const cardinals = Math.abs(dx) > Math.abs(dy)
    ? [[Math.sign(dx),0],[0,Math.sign(dy)]]
    : [[0,Math.sign(dy)],[Math.sign(dx),0]];
  // Take a cardinal step, not a new path around furniture.
  const [x,y] = cardinals[0];
  const next = [position[0] + x, position[1] + y];
  return roomWalkable(next) ? next : null;
}

export function roomWalkable(cell) {
  return cell.every((v,i)=>Number.isInteger(v)&&v>=0&&v<SIZE[i]);
}
export function canStand(x,y,radius=.19,room="cabin",feet=0,pinataSolid=true,roaming=[],canPerform=true) {
  if(thresholdBlocks(room,x,y,radius)||room==="cabin"&&hearthBlocked(x,y,radius,room)||room==="stage"&&(stageBlocks(x,y,radius,canPerform)||stageExtraBlocks(x,y,radius)))return false;
  if(room==="cabin" && fiestaBlocks(x,y,radius,feet,pinataSolid)) return false;
  if(roaming.some(o=>Math.hypot(o.point[0]-x,o.point[1]-y)<radius+o.radius))return false;
  for(let gy=Math.floor(y-radius);gy<=Math.floor(y+radius);gy++) {
    for(let gx=Math.floor(x-radius);gx<=Math.floor(x+radius);gx++) {
      if(roomWalkable([gx,gy],room)) continue;
      const px=Math.max(gx,Math.min(x,gx+1)), py=Math.max(gy,Math.min(y,gy+1));
      if((x-px)**2+(y-py)**2<radius**2) return false;
    }
  }
  return true;
}

const THIRD_PERSON_LIFT=.62;
export const THIRD_PERSON_DISTANCE=2.36;
export const MIN_CAMERA_DISTANCE=1.55;
export const MAX_CAMERA_DISTANCE=3.40;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export const cleanCameraDistance=(n)=>Number.isFinite(n)
  ?Math.round(clamp(n,MIN_CAMERA_DISTANCE,MAX_CAMERA_DISTANCE)*100)/100:THIRD_PERSON_DISTANCE;

export function sweepRoomLens([x,y],[dx,dy],room,height,pinataSolid=true,bodies=[]){
  const length=Math.hypot(dx,dy);
  if(length<.0001)return [x,y];
  const vx=dx/length,vy=dy/length;
  const max=Math.max(0,Math.min(length,wallHit(x,y,vx,vy).distance-.154));
  const safe=clearLensFraction([x,y],vx,vy,room,height,max,pinataSolid,bodies);
  return [x+vx*safe,y+vy*safe];
}

export function followCamera(anchor,heading,room,distance=THIRD_PERSON_DISTANCE,pinataSolid=true,ground,bodies=[]){
  const reach=cleanCameraDistance(distance);
  return sweepRoomLens(anchor,[-Math.cos(heading)*reach,-Math.sin(heading)*reach],room,1.62+(ground??(room==="stage"?stageHeight(...anchor):0)),pinataSolid,bodies);
}

export function duetCamera(player,partner,kind,angle,room,lens,pinataSolid=true,bodies=[]){
  const target=partner.point,pivot=player.point,eyes=player.heading;
  const toward=Math.atan2(target[1]-pivot[1],target[0]-pivot[0]);
  const adjacent=Math.sin(toward-eyes)>=0?1:-1;
  const hug=kind==="hug";
  let best=null;
  for(const off of hug?[0,.57,-.57,1.15,-1.15,1.65,-1.65]:[0,-adjacent*.50,adjacent*.48,-adjacent*.99,adjacent*.97,1.5,-1.5]){
    const a=(hug?toward:eyes)+off,reach=hug?.79:.74;
    const p=sweepRoomLens(pivot,[-Math.cos(a)*reach,-Math.sin(a)*reach],room,lens,pinataSolid,bodies);
    const aim=Math.atan2(target[1]-p[1],target[0]-p[0]);
    const shift=hug?0:adjacent*.29;
    const view=aim-shift,depth=(target[0]-p[0])*Math.cos(view)+(target[1]-p[1])*Math.sin(view);
    if(depth<.345)continue;
    const cost=Math.abs(depth-(hug?.87:.69))*.56+Math.abs(off)*.097;
    if(!best||cost<best.cost)best={camera:p,angle:view,cost};
  }
  return best??{camera:pivot,angle:hug?toward:angle};
}

export function thirdPersonFrame(distance,ground,pitch,height,aspectScale=1){
  // A slightly wider lens helps when there is very little space behind the
  // player. The same focal length/horizon apply to scenery and sprites.
  const focusDepth=Math.max(.66,distance);
  const focal=height*.68*Math.min(1,focusDepth/1.65);
  const eye=ground+THIRD_PERSON_LIFT;
  const floorLine=height*(.753+clampPitch(pitch)*.235);
  return { eye, focal, plane:CAMERA_PLANE*aspectScale*height*.68/focal,
    horizon:floorLine-focal*(1+eye-ground)/focusDepth };
}

export function localAvatarProjection(anchor,camera,angle,{eye,horizon,focal,plane},ground,width,height,jump=0){
  const seen=project(anchor,camera,angle,plane);
  if(!seen||seen.depth<=.68)return null;
  const {center,depth}=seen,unit=focal/depth;
  const floor=horizon+unit*(1+eye-ground);
  const alpha=clamp((depth-.68)/.37,0,1);
  return {depth,center,feet:floor-unit*jump,floor,height:unit*1.43*.775/height,
    width:unit*1.43*.62/width,opacity:alpha*alpha*(3-2*alpha)};
}

export function billboardVisibility(sprite,camera,angle,{eye,horizon,focal,plane},height,room,pinataSolid=true){
  // Clip only where foreground geometry is closer than the avatar's plane.
  // This lets props cover the legs from behind without lifting the sprite.
  const cols=32,rows=44,fx=Math.cos(angle),fy=Math.sin(angle),limit=sprite.depth-.025;
  const top=sprite.feet-sprite.height*height, left=sprite.center-sprite.width/2;
  let path="", hidden=0;
  const visible=(sx,sy)=>{
    const lateral=(2*sx-1)*plane, dx=fx-fy*lateral,dy=fy+fx*lateral;
    const hit=wallHit(...camera,dx,dy);
    const wall=hit.distance<limit;
    const furniture=room==="cabin"?fiestaOccluders(...camera,dx,dy,Math.min(limit,hit.distance),pinataSolid):
      boxColumns(stagePhysical,...camera,dx,dy,Math.min(limit,hit.distance));
    const faces=room==="stage"?nearDeckFaces(...camera,dx,dy,limit):null;
    const hearth=room==="cabin"?hearthColumn(...camera,dx,dy,room,Math.min(limit,hit.distance)):null;
    return (row)=>{
      if(wall)return false;
      const slope=(horizon-(row??sy))/focal;
      if(hearth&&hearthSolid(hearth,eye+1+slope*hearth.depth))return false;
      if(furniture?.length&&fiestaOccludes(furniture,eye+1,slope))return false;
      if(faces){
        for(const face of faces){
          const z=eye+1+slope*face.depth;
          if(z>=0&&z<=face.top)return false;
        }
        if(slope<0&&STAGE.some(deck=>{
          const d=(deck.top-eye-1)/slope;
          return d>0&&d<limit&&inDeck(camera[0]+dx*d,camera[1]+dy*d,deck);
        }))return false;
      }
      return true;
    };
  };
  const norm=(n,d)=>+(n/d).toFixed(5);
  for(let i=0;i<cols;i++){
    const column=visible(left+(i+.5)*sprite.width/cols);
    let start=-1;
    for(let j=0;j<=rows;j++){
      if(j<rows&&column(top+(j+.5)*sprite.height*height/rows)){
        if(start<0)start=j;
      }else{
        if(j<rows)hidden++;
        if(start>=0){
          path+=`M${norm(i,cols)} ${norm(start,rows)}H${norm(i+1,cols)}V${norm(j,rows)}H${norm(i,cols)}Z`;
          start=-1;
        }
      }
    }
  }
  return { path:hidden?path:null, shadow:visible(sprite.center,sprite.floor)() };
}

export function slidePosition([x,y], dx,dy, room="cabin",feet=0,pinataSolid=true,roaming=[],canPerform=true) {
  // Substeps avoid stepping through a prop at low refresh rates.
  const count=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.09));
  for(let i=0;i<count;i++) {
    const floor=room==="stage"?stageHeight:timberHeight;
    const climb=(a,b)=>Math.abs(floor(a,b)-floor(x,y))<.21||room==="cabin"&&feet>=floor(a,b)-.012;
    const clear=(a,b)=>{
      let solid=pinataSolid;
      if(solid&&room==="cabin"){
        const oldD=Math.hypot(x-PINATA[0],y-PINATA[1]);
        // A player standing at the center when the piñata reappears can only move out.
        if(oldD<PINATA_RADIUS+.19&&Math.hypot(a-PINATA[0],b-PINATA[1])>oldD+.00001)solid=false;
      }
      if(roaming.some(o=>{const was=Math.hypot(x-o.point[0],y-o.point[1]),next=Math.hypot(a-o.point[0],b-o.point[1]);
        return next<o.radius+.19&&next<=was+.00001||next<o.radius+.19&&was>=o.radius+.19;}))return false;
      return canStand(a,b,.19,room,feet,solid,[],canPerform)&&climb(a,b);
    };
    if(clear(x+dx/count,y)) x+=dx/count;
    if(clear(x,y+dy/count)) y+=dy/count;
  }
  return [x,y];
}

export function walkVector(heading, directions) {
  let x=0,y=0;
  for(const direction of new Set(directions)) {
    x+=Math.cos(heading+direction*Math.PI/2);
    y+=Math.sin(heading+direction*Math.PI/2);
  }
  const length=Math.hypot(x,y);
  return length<1e-6?[0,0]:[x/length,y/length];
}
