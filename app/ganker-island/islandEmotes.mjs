import { canStand,slidePosition } from "./perspective.mjs";
import { stageHeight } from "./stage.mjs";
import { angleDelta,strideFrames } from "./islandMotion.mjs";
import { GIFTS,TREATS } from "./fiestaCatalog.mjs";
import { banquetItem } from "./banquetCatalog.mjs";
import { danceEmotes } from "./islandDances.mjs";

export const soloEmotes=Object.freeze([
  {id:"wave",es:"Saludar",en:"Wave",icon:"✋",ms:2200},
  {id:"sit",es:"Sentarse en el piso",en:"Sit on the floor",icon:"▰",ms:0},
  {id:"laugh",es:"Reírse",en:"Laugh",icon:"☺",ms:2650},
  {id:"floorlaugh",es:"Reír de rodillas",en:"Laugh on your knees",icon:"✧",ms:3900},
  {id:"kiss",es:"Lanzar un beso",en:"Blow a kiss",icon:"♥",ms:1900},
]);

export const pairEmotes=Object.freeze([
  {id:"hug",es:"Abrazo",en:"Hug",icon:"♡"},
  {id:"sidewalk",es:"Caminar abrazados",en:"Arm around a friend",icon:"♧"},
  {id:"hands",es:"Darse la mano",en:"Hold hands",icon:"✦"},
]);
const solo=new Map([...soloEmotes,...danceEmotes].map(item=>[item.id,item]));
const repeats=new Set([...danceEmotes.map(item=>item.id),"sing"]);
export const loopingEmote=id=>repeats.has(id);
solo.set("sing",{id:"sing",ms:4800});
solo.set("sparkWave",{id:"sparkWave",ms:1180});
solo.set("ticketGive",{id:"ticketGive",ms:1040});
solo.set("pinata",{id:"pinata",ms:690}); // A contextual action, not a wheel emote.
solo.set("eat",{id:"eat",ms:890});
solo.set("give",{id:"give",ms:1150});
solo.set("receive",{id:"receive",ms:1020});
export const pairKinds=new Set(pairEmotes.map(item=>item.id));
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const mix=(a,b,t)=>a+(b-a)*t;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export const validGameId=(id)=>typeof id==="string"&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
const poseToken=value=>typeof value==="string"?value.split("|")[0]:"";
export const soloName=(value)=>{const id=poseToken(value);return solo.has(id)?id:null;};
const handKind={a:"stick",g:"gift",o:"ornament",s:"sweet",c:"cane",f:"food",i:"ice",m:"mic",b:"sparkler"};
function readHand(value){
  const m=typeof value==="string"?/\|([agoscfimb])([0-9a-j])([1-3])$/.exec(value):null;if(!m)return null;
  const kind=handKind[m[1]],style=parseInt(m[2],36);
  if(kind==="stick"||kind==="mic"||kind==="sparkler"?style!==0:kind==="gift"?!GIFTS[style]:kind==="food"||kind==="ice"?!banquetItem({kind,style}):TREATS[style]?.kind!==kind)return null;
  return {kind,style,bites:Number(m[3])};
}

export function emotePose(id,started,now,side=1,leader=false){
  if(!Number.isFinite(started))return null;
  const age=Math.max(0,now-started);
  const item=solo.get(id);
  if(!item&&!pairKinds.has(id))return null;
  if(item?.ms&&age>=item.ms&&!loopingEmote(id))return null;
  const elapsed=item?.ms&&loopingEmote(id)?age%item.ms:age;
  return {id,elapsed,progress:item?.ms?clamp(elapsed/item.ms,0,1):id==="hug"?clamp(elapsed/3400,0,1):0,side,leader};
}

const signalPattern=/^([~!])([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})([+-])$/i;
export const duetSignal=(id,side,released=false)=>validGameId(id)?`${released?"!":"~"}${id}${side<0?"-":"+"}`:null;
export function readDuetSignal(value){
  const match=signalPattern.exec(poseToken(value));
  return match?{id:match[2],side:match[3]==="-"?-1:1,released:match[1]==="!"}:null;
}

const strideDistance=1.58;
export const strideAt=distance=>distance*strideFrames/strideDistance;
const wrapStride=n=>(n%strideFrames+strideFrames)%strideFrames;

export function packIslandMotion(point,{walking=false,running=false,crouch=0,jump=0,emote=null,started=0,signal=null,gait,held}={}){
  const paired=readDuetSignal(signal);
  // The old timestamp slot is unused outside solo emotes. Positive stride
  // values start at 1 so the older zero packets still work as before.
  const phase=Number.isFinite(gait)&&walking?1+Math.round(wrapStride(gait)*100):0;
  const code=Object.keys(handKind).find(k=>handKind[k]===held?.kind);
  const hint=code&&Number.isInteger(held.style)?`|${code}${held.style.toString(36)}${[1,2,3].includes(held.bites)?held.bites:3}`:"";
  return [Math.round(point[0]*100),Math.round(point[1]*100),walking?1:0,running?1:0,Math.round(clamp(crouch,0,1)*20),
    Math.round(clamp(jump,0,2.65)*100),(paired?poseToken(signal):soloName(emote)??"")+hint,!paired&&solo.has(emote)&&Number.isSafeInteger(started)?started:phase];
}

export function islandMotionCommon(player,room,serverOffset=0,pinataSolid=true){
  const cell=[player.x+.5,player.y+.5];
  const data=player.motion;
  const heading=Number.isInteger(player.look?.d)&&player.look.d>=0&&player.look.d<360?player.look.d*Math.PI/180:-Math.PI/2;
  const valid=Array.isArray(data)&&data.length===8&&Number.isInteger(data[0])&&Number.isInteger(data[1]);
  const proposed=valid?[data[0]/100,data[1]/100]:cell;
  const lift=Number.isInteger(data?.[5])?clamp(data[5]/100,0,room==="cabin"?2.65:.9):0;
  const point=valid&&Math.abs(proposed[0]-cell[0])<=.51&&Math.abs(proposed[1]-cell[1])<=.51&&canStand(...proposed,.12,room,lift,pinataSolid)?proposed:cell;
  const stamp=Date.parse(player.last_seen);
  if(!valid)return {point,heading,legacy:true,walking:false,running:false,crouch:0,jump:0,emote:null,started:0,signal:null,stamp};
  const held=readHand(data[6]),candidate=soloName(data[6]),raw=Number.isSafeInteger(data[7])?data[7]:0;
  const action=candidate==="sing"&&held?.kind!=="mic"||candidate==="sparkWave"&&held?.kind!=="sparkler"?null:candidate;
  return {point,heading,walking:data[2]===1,running:data[3]===1,crouch:Number.isInteger(data[4])?clamp(data[4]/20,0,1):0,
    jump:lift,emote:action,started:action&&raw>1e11?raw-serverOffset:0,
    phase:!action&&raw>=1&&raw<=strideFrames*100+1?(raw-1)/100:null,signal:readDuetSignal(data[6]),held,stamp};
}

export const walkableSweep=(from,to,room)=>dist(slidePosition(from,to[0]-from[0],to[1]-from[1],room),to)<.026;

export function pairedPlacement(point,heading,id,room,side=1){
  const x=Math.cos(heading),y=Math.sin(heading),s=side<0?-1:1;
  // Model +X is the body side [sin(heading), -cos(heading)] in this room.
  const along=id==="hug"?.135:id==="sidewalk"?.014:0, across=id==="hug"?0:s*(id==="hands"?.290:.258);
  const target=[point[0]+x*along+y*across,point[1]+y*along-x*across];
  if(!canStand(...target,.19,room)||!walkableSweep(point,target,room))return null;
  if(room==="stage"&&Math.abs(stageHeight(...point)-stageHeight(...target))>.18)return null;
  return {point:target,side:s,heading:id==="hug"?heading+Math.PI:heading,leadHeading:heading};
}

export function startPairedPlacement(leader,heading,follower,id,room){
  const into=id==="hug"&&dist(leader,follower)>.06?Math.atan2(follower[1]-leader[1],follower[0]-leader[0]):heading;
  let next=null,best=Infinity;
  for(const turn of [0,.42,-.42,.82,-.82,1.27,-1.27,Math.PI]){
    for(const side of id==="hug"?[1]:[1,-1]){
      const shape=pairedPlacement(leader,into+turn,id,room,side);
      if(!shape||!walkableSweep(follower,shape.point,room))continue;
      const cost=dist(follower,shape.point)*.45+Math.abs(turn)*.72+(side===-1?.006:0);
      if(cost<best){best=cost;next=shape;}
    }
  }
  return next;
}

// Move two collision circles as one formation. A blocked companion slows or
// stops the leader instead of jumping sides or falling in behind the leader.
export function stepPairedLeader(from,wanted,heading,turn,kind,room,side){
  const before=pairedPlacement(from,heading,kind,room,side);
  for(const [advance,rotate] of [[1,1],[1,.5],[1,0],[.5,1],[.5,0],[0,1],[0,.5],[0,0]]){
    const point=advance===0?from:slidePosition(from,wanted[0]*advance,wanted[1]*advance,room);
    const facing=heading+turn*rotate;
    const shape=pairedPlacement(point,facing,kind,room,side);
    if(shape&&(!before||walkableSweep(before.point,shape.point,room)))return {point,heading:facing,shape};
  }
  return {point:from,heading,shape:before};
}

export function followPairPoint(start,target,progress,room){
  const u=clamp(progress,0,1),q=u*u*(3-2*u);
  if(u===1)return target;
  return slidePosition(start,(target[0]-start[0])*q,(target[1]-start[1])*q,room);
}

// Play a short buffer on the server timeline, not on individual arrivals.
// Presence snapshots and the group-walk camera then share the same continuous
// speed. Slow delivery may coast briefly, but can never walk through furniture.
const playbackDelay=185,maxCoast=166;
function trackPose(track,now,room,pinataSolid=track.pinataSolid){
  const samples=track.samples,renderAt=now-track.offset-(track.sampled?860:playbackDelay);
  const i=samples.findIndex(s=>s.time>=renderAt),b=i<0?samples.at(-1):samples[i],a=samples[(i<0?samples.length-1:Math.max(0,i-1))];
  const t=a===b?0:clamp((renderAt-a.time)/(b.time-a.time),0,1);
  const step=dist(a.point,b.point);
  const walk=a!==b&&step>Math.max(.012,(b.time-a.time)*.00013);
  const jump=mix(a.jump,b.jump,t);
  let point=t===1?b.point:t===0?a.point:slidePosition(a.point,(b.point[0]-a.point[0])*t,(b.point[1]-a.point[1])*t,room,jump,pinataSolid);
  let phase=mix(a.phase,b.phase,t),distance=mix(a.distance,b.distance,t),walking=walk;
  let running=walk&&(t<.5?a.running:b.running);
  const overdue=renderAt-b.time;
  if(i<0&&b.walking&&overdue>0&&b.velocity){
    const t=clamp(overdue/maxCoast,0,1),seconds=t*(1-t*.5)*maxCoast/1000;
    point=slidePosition(b.point,b.velocity[0]*seconds,b.velocity[1]*seconds,room,b.jump,pinataSolid);
    const extra=dist(b.point,point);distance+=extra;phase+=strideAt(extra);
    walking=t<.97&&Math.hypot(...b.velocity)>.14&&(extra>.002||overdue<18);running=walking&&b.running;
  }
  return {point,heading:a.heading+angleDelta(b.heading,a.heading)*t,distance,phase,gait:Math.round(wrapStride(phase)*4)/4,walking,running,
    crouch:mix(a.crouch,b.crouch,t),jump};
}

export function peerTrackAt(track,now,room,pinataSolid=track.pinataSolid){
  const pose=trackPose(track,now,room,pinataSolid),correction=track.correction;
  if(!correction||now>=correction.until)return pose;
  const ratio=clamp((correction.until-now)/(correction.until-correction.at),0,1);
  const q=ratio*ratio;
  const point=slidePosition(pose.point,correction.dx*q,correction.dy*q,room,pose.jump,pinataSolid);
  const phase=pose.phase+correction.phase*q;
  return {...pose,point,heading:pose.heading+correction.turn*q,phase,gait:Math.round(wrapStride(phase)*4)/4};
}

export function recordPeerTrack(previous,sample,at,room="cabin",sampled=false,pinataSolid=true){
  const {point,heading,walking,running,legacy,phase,stamp,crouch=0,jump=0}=sample;
  const last=previous?.samples.at(-1),known=Number.isFinite(stamp);
  const time=known?stamp:at-(previous?.offset??0);
  if(last&&time<=last.time)return previous;
  const step=last?dist(last.point,point):0,span=last?time-last.time:0;
  const reset=!last||step>(sampled?6.2:2.75)||(span>(sampled?2400:800)&&step>1.24);
  const receipt=at-time,offset=reset?receipt:previous.offset+clamp((receipt-previous.offset)*.20,-13,28);
  const base={point,heading,time,crouch,jump,walking:!legacy&&Boolean(walking),running:Boolean(running)};
  if(reset)return {offset,sampled,pinataSolid,samples:[{...base,phase:phase??0,distance:0}]};
  // Keep a resting sample close to the first step after long idle periods.
  const bridge=span>325&&!last.walking?{...last,time:time-Math.min(160,span/2)}:undefined;
  const timing=Math.max(32,time-(bridge??last).time);
  const velocity=point.map((x,i)=>(x-last.point[i])*1000/timing);
  const ratio=Math.min(1,(running?4.8:3.25)/Math.max(.01,Math.hypot(...velocity)));
  const advance=strideAt(step),expected=last.phase+advance;
  const correction=step>.012&&Number.isFinite(phase)?clamp(wrapStride(phase-expected+strideFrames/2)-strideFrames/2,-.62,.62):0;
  const track={sampled,pinataSolid,offset:step>.015&&span>800&&!last.walking?receipt:offset,samples:[...previous.samples.slice(bridge?-6:-7),...(bridge?[bridge]:[]),{
    ...base,velocity:step>.012?velocity.map(v=>v*ratio):last.velocity,
    phase:last.phase+Math.max(0,advance+correction),distance:last.distance+step,
  }]};
  // If a stalled packet arrives after the playhead, decay its residual over
  // the next few frames instead of teleporting to a different interpolation.
  const shown=peerTrackAt(previous,at,room),revised=trackPose(track,at,room);
  const dx=shown.point[0]-revised.point[0],dy=shown.point[1]-revised.point[1],turn=angleDelta(shown.heading,revised.heading);
  const phaseCorrection=wrapStride(shown.phase-revised.phase+strideFrames/2)-strideFrames/2;
  if(Math.hypot(dx,dy)>.0005||Math.abs(turn)>.0005||Math.abs(phaseCorrection)>.015)track.correction={at,until:at+112,dx,dy,turn,phase:phaseCorrection};
  return track;
}
