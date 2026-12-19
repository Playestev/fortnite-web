export const touchIds=Object.freeze(["pad","jump","crouch","run","interact"]);
export const defaultTouchLayout=Object.freeze({
  portrait:Object.freeze({pad:[0,1],jump:[1,1],crouch:[.70,1],run:[1,.20],interact:[.70,.20],padScale:1}),
  landscape:Object.freeze({pad:[0,1],jump:[1,1],crouch:[.76,1],run:[1,.26],interact:[.76,.26],padScale:1}),
});
export const neutralStick=Object.freeze([0,0]);
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const unit=(n)=>clamp(n,0,1);
export const cleanPadScale=value=>Number.isFinite(value)?Math.round(clamp(value,.65,1.50)*100)/100:1;

export function cleanTouchLayout(input){
  return Object.fromEntries(["portrait","landscape"].map(orientation=>[orientation,{
    ...Object.fromEntries(touchIds.map(id=>{
      const point=input?.[orientation]?.[id], defaults=defaultTouchLayout[orientation][id];
      return [id,defaults.map((fallback,i)=>Array.isArray(point)&&Number.isFinite(point[i])?unit(point[i]):fallback)];
    })),padScale:cleanPadScale(input?.[orientation]?.padScale),
  }]));
}

export function placeTouchControl(x,y,area,control){
  const at=(value,start,length,size)=>{
    if(length<=0)return .5;
    const margin=Math.min(.5, size/(2*length));
    return clamp((value-start)/length,margin,1-margin);
  };
  return [at(x,area.left,area.width,control.width),at(y,area.top,area.height,control.height)];
}

export function readStick(dx,dy,radius){
  const length=Math.hypot(dx,dy);
  if(!length||radius<=0)return {motion:neutralStick, offset:neutralStick};
  const ratio=Math.min(length/radius,1);
  const strength=Math.max(0,(ratio-.15)/.85);
  return {motion:[dx/length*strength,dy/length*strength],offset:[dx/length*ratio,dy/length*ratio]};
}

export function mixIslandMovement(heading,[dx,dy],[x,y]){
  const cos=Math.cos(heading),sin=Math.sin(heading);
  const worldX=dx-x*sin-y*cos,worldY=dy+x*cos-y*sin;
  const scale=Math.max(1,Math.hypot(worldX,worldY));
  return [worldX/scale,worldY/scale];
}

export function chatSwipeTarget(dx,dy){
  const dominant=Math.abs(dx)>=Math.abs(dy)?dx:dy;
  return Math.abs(dominant)>=30?dominant<0:null;
}
