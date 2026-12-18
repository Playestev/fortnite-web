export const orbitStart=12;

export function clampOrbit(degrees){
  return Number.isFinite(degrees)?Math.max(0,Math.min(360,Math.round(degrees))):0;
}

export function wrapOrbit(degrees){
  return Number.isFinite(degrees)?((Math.round(degrees)%360)+360)%360:0;
}

export function createOrbitFrames(render,limit=40){
  const frames=new Map();
  return degrees=>{
    const key=(Math.round(wrapOrbit(degrees)/3)*3)%360;
    if(frames.has(key)){
      const hit=frames.get(key);frames.delete(key);frames.set(key,hit);return hit;
    }
    const next=render(key);
    frames.set(key,next);
    if(frames.size>limit)frames.delete(frames.keys().next().value);
    return next;
  };
}

export function createOrbitQueue(request,cancel,draw){
  let frame=null,value=orbitStart;
  return {
    set(next){
      value=next;
      if(frame!==null)return;
      frame=request(()=>{frame=null;draw(value);});
    },
    clear(){
      if(frame!==null)cancel(frame);
      frame=null;
    },
  };
}
