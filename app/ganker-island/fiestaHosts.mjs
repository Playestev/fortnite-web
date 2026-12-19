import { HOST_LOOK } from "./fiestaCatalog.mjs";
import { instance,mesh } from "./fiestaMeshes.mjs";
import { makeKnight } from "./knightModel.mjs";
import { knightModelUnit } from "./knightPixels.mjs";
import { shade } from "./wardrobe.mjs";

export const HOST_RADIUS=.24;
const hosts=[
  {id:"nico",name:"Nico",look:{...HOST_LOOK,h:97},points:[[3.00,6.62],[3.17,4.38],[2.98,3.28],[4.13,2.97],[4.41,4.76],[4.18,6.62]],delay:2.2},
  {id:"clara",name:"Clara",look:{wardrobe:2,body:2,h:97,hs:8,sk:"#d8a180",bc:"#59302e",hc:"#4d302d",fs:2,holiday:"wsa",hd:10,yc:"#93283a"},
    points:[[9.35,6.73],[9.56,8.05],[10.21,7.88],[10.48,6.22],[10.13,5.25],[9.41,5.30]],delay:12.1},
].map(host=>{
  let perimeter=0;
  const legs=host.points.map((a,i)=>{
    const b=host.points[(i+1)%host.points.length],span=Math.hypot(b[0]-a[0],b[1]-a[1]),from=perimeter;
    perimeter+=span+ .30;
    return {a,b,span,from,until:perimeter};
  });
  return {...host,legs,perimeter};
});

export function hostsAt(time,conversation=null,delay={}){
  return hosts.map(host=>{
    if(host.id===conversation?.id)return {...conversation,walking:false,talking:true};
    const phase=(Math.max(0,time-(delay[host.id]??0))*.00050+host.delay)%host.perimeter;
    const leg=host.legs.find(l=>phase<l.until),d=Math.min(leg.span,phase-leg.from),t=d/leg.span;
    const dx=leg.b[0]-leg.a[0],dy=leg.b[1]-leg.a[1],walking=phase-leg.from<leg.span;
    return {id:host.id,name:host.name,look:host.look,point:[leg.a[0]+dx*t,leg.a[1]+dy*t],heading:Math.atan2(dy,dx),
      walking,gait:walking?Math.floor(2*(phase-leg.from)*6/.91)%12:0,talking:false};
  });
}

export function patrolFrame(time,previous,player,speaking=null,dialogDelay={}){
  const waiting={...previous?.waiting},last=previous?.at??time,dt=Math.max(0,time-last),minimum=HOST_RADIUS+.216;
  const delay=()=>Object.fromEntries(hosts.map(({id})=>[id,(dialogDelay[id]??0)+(waiting[id]??0)]));
  const candidates=hostsAt(time,speaking,delay());
  for(let i=0;i<candidates.length;i++){
    const h=candidates[i];if(h.id===speaking?.id||!player||Math.hypot(h.point[0]-player[0],h.point[1]-player[1])>=minimum+.07)continue;
    const old=previous?.hosts?.[i];let wait=dt;
    if(!old||Math.hypot(old.point[0]-player[0],old.point[1]-player[1])<minimum){
      // Starting beside an actor should not let it materialize through the seat.
      for(let q=100;q<=1400;q+=100){const v=hostsAt(time-q,null,delay())[i];
        if(Math.hypot(v.point[0]-player[0],v.point[1]-player[1])>=minimum){wait=Math.max(dt,q);break;}}
    }
    waiting[h.id]=(waiting[h.id]??0)+wait;
    candidates[i]={...hostsAt(time,speaking,delay())[i],walking:false};
  }
  return {at:time,waiting,hosts:candidates};
}

const boxFaces=[[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]];
const faceShade=[1,.86,.68,.79,1.11,.84];
const actors=new Map();
function actorFaces(host){
  const key=`${host.id}:${Number(host.walking)}:${host.walking?host.gait:0}:${Number(host.talking)}`;
  if(actors.has(key))return actors.get(key);
  const m=mesh(),base=makeKnight(host.look,{walking:host.walking,frame:host.gait/2,talking:host.talking}),
    color=(c,n)=>shade(c||"#db8d6d",n??1);
  for(const part of base){
    const world=v=>{const [x,z,y]=part.transform?part.transform(...v):v;return [x,-y,z];};
    const poly=(pts,fill)=>{for(let j=1;j<pts.length-1;j++)m.tri(pts[0],pts[j],pts[j+1],fill);};
    if(part.surfaces){
      const points=part.points.map(world);
      for(const face of part.surfaces)poly(face.ids.map(i=>points[i]),color(face.color,face.light));
    }else if(part.rim){
      const front=part.rim.map(([x,z])=>world([x,z,part.z]));
      poly(front,color(part.color,1));
      if(part.decal||part.d<=0)continue;
      const back=part.rim.map(([x,z])=>world([x,z,part.z-part.d]));
      poly(back,color(part.color,.85));
      for(let j=0;j<front.length;j++){
        const k=(j+1)%front.length;m.quad(front[j],front[k],back[k],back[j],color(part.color,.83));
      }
    }else{
      const x=part.x-part.w/2,X=x+part.w,z=part.y-part.h/2,Z=z+part.h,y=part.z+part.d/2,Y=y-part.d;
      const corners=[[x,z,y],[X,z,y],[X,Z,y],[x,Z,y],[x,z,Y],[X,z,Y],[X,Z,Y],[x,Z,Y]].map(world);
      boxFaces.forEach((ids,i)=>poly(ids.map(j=>corners[j]),color(part.color,faceShade[i])));
    }
  }
  actors.set(key,m.faces);return m.faces;
}

const shadow=(()=>{const m=mesh(),n=12;for(let i=0;i<n;i++){
  const a=i*Math.PI*2/n,b=(i+1)*Math.PI*2/n,p=t=>[Math.cos(t)*.28,Math.sin(t)*.22,.009];
  m.tri([0,0,.009],p(a),p(b),"#382518",{alpha:.41});
}return m.faces;})();

export function hostGeometry(hosts){
  return hosts.flatMap(host=>[instance(shadow,...host.point,0,host.heading,.76),instance(actorFaces(host),...host.point,.010,host.heading+Math.PI/2,knightModelUnit*.94)]);
}
