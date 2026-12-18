import {emotePose,followPairPoint,pairedPlacement,startPairedPlacement,walkableSweep} from "./islandEmotes.mjs";
import {knightFloorLift,knightModelUnit} from "./knightPixels.mjs";
import {knightArmBounds} from "./knightModel.mjs";
import {strideFrames} from "./islandMotion.mjs";
import {project,slidePosition} from "./perspective.mjs";
import {stageHeight} from "./stage.mjs";

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const along=(point,h,forward,side)=>[point[0]+Math.cos(h)*forward+Math.sin(h)*side,point[1]+Math.sin(h)*forward-Math.cos(h)*side];
const between=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const ground=(p,room)=>room==="stage"?stageHeight(...p):0;
const validTime=pair=>Number.isFinite(pair.started)&&Number.isFinite(pair.expires);
const ease=u=>{const t=clamp(u);return t*t*(3-2*t);};
const matching=(actor,pair)=>actor?.signal?.id===pair.id?actor.signal:null;

// Only the server's accepted duet list creates a link. Presence signals carry
// the leader's selection of side and let an existing link release promptly.
export function frameIslandDuets(actors,pairs,previous,now,room,myId,localFormation){
  const memory=new Map();
  for(const pair of pairs){
    if(!validTime(pair)||now>=pair.expires)continue;
    const leader=actors.get(pair.leader),follower=actors.get(pair.follower);
    if(!leader||!follower||matching(leader,pair)?.released||matching(follower,pair)?.released)continue;
    const prior=previous.get(pair.id);
    if(prior?.endedAt!=null)continue;
    const signal=pair.leader===myId?(localFormation?.id===pair.id?localFormation:null):matching(leader,pair);
    const first=prior?prior.first:startPairedPlacement(leader.point,leader.heading,follower.point,pair.kind,room);
    const side=signal?.side??first?.side??1,heading=signal?leader.heading:first?.leadHeading??leader.heading;
    const formation=signal||first?pairedPlacement(leader.point,heading,pair.kind,room,side):null;
    const start=prior?.start??follower.point;
    const close=formation&&distance(start,formation.point)<.041;
    const joinMs=prior?.joinMs??(close?1:Math.min(530,250+distance(start,formation?.point??leader.point)*143));
    const approachAt=prior?.approachAt??Math.max(pair.started,now-85);
    const elapsed=Math.max(0,now-approachAt),progress=clamp(elapsed/joinMs),ready=progress===1;
    const shape=formation&&(!ready||prior?.assembled||walkableSweep(prior?.target??start,formation.point,room))?formation:null;
    const target=shape?followPairPoint(start,shape.point,progress,room):prior?.target??follower.point;
    const assembled=Boolean(prior?.assembled||shape&&ready);
    const walking=Boolean(shape&&ready&&pair.kind!=="hug"&&leader.walking);
    const coming=Boolean(shape&&!ready&&distance(start,shape.point)>.08);
    const contact=shape?ease((progress-.49)/.49):0;
    const phase=leader.gait??0, followerPhase=coming?Math.round(distance(start,target)*strideFrames*4/1.05)/4%strideFrames:phase;
    const leadPose=emotePose(pair.kind,pair.started,now,side,true),followPose=emotePose(pair.kind,pair.started,now,-side,false);
    const link={pair,side,ready,assembled,valid:Boolean(shape),heading,contact};
    Object.assign(leader,{heading,walking,running:walking&&leader.running,jump:0,crouch:0,emote:null,
      duet:leadPose&&contact>0?{...leadPose,contact,member:pair.follower}:null,link:{...link,lead:true}});
    Object.assign(follower,{point:target,heading:shape?.heading??follower.heading,walking:walking||coming,running:walking&&leader.running,jump:0,crouch:0,emote:null,gait:followerPhase,
      duet:followPose&&contact>0?{...followPose,contact,member:pair.leader}:null,
      link:{...link,lead:false,heading:shape?.heading??follower.heading,point:target,gait:followerPhase,walking:walking||coming,running:walking&&leader.running}});
    memory.set(pair.id,{first,start,joinMs,approachAt,assembled,target,follower:pair.follower});
  }

  // On release, a bystander may still have a pre-release presence packet.
  // Pin the visual follower momentarily, then blend only to their own position.
  for(const [id,prior] of previous){
    if(memory.has(id))continue;
    const actor=actors.get(prior.follower),endedAt=prior.endedAt??now;
    const signal=actor?.signal?.id===id?actor.signal:null;
    const awaiting=signal&&!signal.released;
    if(now-endedAt>(awaiting?2200:1150))continue;
    memory.set(id,{...prior,endedAt});
    if(!actor||actor.link||prior.follower===myId)continue;
    const age=now-endedAt,isRelease=signal?.released;
    const canBlend=isRelease||!awaiting&&age>650;
    const t=canBlend?ease((age-(isRelease?20:650))/(isRelease?205:360)):0;
    const origin=prior.target;
    actor.point=t===1?actor.point:slidePosition(origin,(actor.point[0]-origin[0])*t,(actor.point[1]-origin[1])*t,room);
    if(t<.9)actor.walking=false;
  }
  return memory;
}

const heightScale=actor=>knightArmBounds(actor.look,1).height;

function contactOnCanvas(actor,contactDepth,camera,angle,{eye,horizon,focal,plane},width,height,room){
  const here=project(actor.point,camera,angle,plane);
  if(!here)return null;
  const yaw=Math.PI+actor.heading-angle,cy=Math.cos(yaw),sy=Math.sin(yaw);
  const unit=Math.min(height*2.7/1.43,focal/here.depth),scale=unit*knightModelUnit;
  const atFloor=horizon+focal/here.depth*(1+eye-ground(actor.point,room));
  const depth=clamp((here.depth-contactDepth)/knightModelUnit,-20,20);
  const baseX=here.center*width;
  return {
    model([x,y]){
      const u=(x-baseX)/scale;
      return [u*cy+depth*sy,(atFloor-y)/scale-knightFloorLift+.20*depth,-u*sy+depth*cy];
    },
    reach(side){
      const shoulder=knightArmBounds(actor.look,side),fore=depth-shoulder.x*sy;
      const radius=Math.sqrt(Math.max(.02,(shoulder.reach-.29)**2-fore*fore))*scale;
      return {at:[baseX+shoulder.x*cy*scale,atFloor-scale*(knightFloorLift+shoulder.y-.20*depth)],radius};
    },
  };
}

// Nearest point inside both shoulder-reach discs. In a close-up from an
// oblique angle or with differently sized avatars, the nominal midpoint alone
// isn't always reachable, even though there is an excellent grip nearby.
function sharedGrip(origin,a,b){
  if(!a||!b)return origin;
  const inside=(p,c)=>distance(p,c.at)<=c.radius+.0001;
  if(inside(origin,a)&&inside(origin,b))return origin;
  const candidates=[];
  const edge=(c)=>between(c.at,origin,Math.min(1,c.radius/Math.max(.001,distance(c.at,origin))));
  for(const p of [edge(a),edge(b)])if(inside(p,a)&&inside(p,b))candidates.push(p);
  const d=distance(a.at,b.at);
  if(d>.0001&&d<a.radius+b.radius&&d>Math.abs(a.radius-b.radius)){
    const along=(a.radius*a.radius-b.radius*b.radius+d*d)/(2*d);
    const off=Math.sqrt(Math.max(0,a.radius*a.radius-along*along));
    const dirX=(b.at[0]-a.at[0])/d,dirY=(b.at[1]-a.at[1])/d, mid=between(a.at,b.at,along/d);
    candidates.push([mid[0]-dirY*off,mid[1]+dirX*off],[mid[0]+dirY*off,mid[1]-dirX*off]);
  }
  candidates.sort((x,y)=>distance(x,origin)-distance(y,origin)||y[1]-x[1]);
  return candidates[0]??between(a.at,b.at,a.radius/(a.radius+b.radius));
}

// The two hands are aimed at exactly the same projected room coordinate. The
// inverse billboard transform converts it back to a 3-D hand goal per actor.
export function duetArmGoals(actor,partner,camera,angle,frame,width,height,room){
  const {eye,horizon,focal,plane}=frame;
  const {id,side,leader}=actor.duet;
  const floor=(ground(actor.point,room)+ground(partner.point,room))/2;
  const target={};
  for(const arm of id==="hug"?[-1,1]:[side]){
    let point,y;
    if(id==="hands"){
      const stride=actor.walking?Math.sin(actor.gait*2*Math.PI/strideFrames):0;
      point=along(between(actor.point,partner.point,.50),actor.heading,stride*.017,.0);
      y=floor+.455+(heightScale(actor)+heightScale(partner))*.145+Math.abs(stride)*.010;
    }else if(id==="sidewalk"){
      point=along(between(actor.point,partner.point,leader?.73:.63),actor.heading,leader?-.036:-.040,0);
      y=ground(partner.point,room)+(leader?.548:.417)+heightScale(partner)*(leader?.32:.24);
    }else{
      // Wrap each elbow past the partner’s shoulder, with palms resting on
      // different parts of the back instead of converging in front.
      point=along(partner.point,actor.heading,arm===side?.042:.032,arm*.053);
      y=ground(partner.point,room)+(leader?(arm===side?.51:.435):(arm===side?.46:.526))+heightScale(partner)*.34;
    }
    const contact=project(point,camera,angle,plane);
    if(!contact)continue;
    const canvas=contactOnCanvas(actor,contact.depth,camera,angle,frame,width,height,room);
    if(!canvas)continue;
    let px=[contact.center*width,horizon+focal/contact.depth*(1+eye-y)];
    if(id==="hands"){
      const other=contactOnCanvas(partner,contact.depth,camera,angle,frame,width,height,room);
      const ownReach=canvas.reach(arm),otherReach=other?.reach(partner.duet?.side??-arm);
      px=leader?sharedGrip(px,ownReach,otherReach):sharedGrip(px,otherReach,ownReach);
    }
    target[arm]=canvas.model(px);
  }
  return target;
}
