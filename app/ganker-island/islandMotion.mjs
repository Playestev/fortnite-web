import { danceMotion } from "./islandDances.mjs";

export const strideFrames=16;
// The model faces us at yaw zero: its anatomical right is negative body X.
export const RIGHT_GRIP=-1,LEFT_GRIP=1;
export const seatedHip=3.29;
export const angleDelta=(target,current)=>Math.atan2(Math.sin(target-current),Math.cos(target-current));
export const cameraMode=(saved)=>["auto","first","third"].includes(saved)?saved:"third";
export function automaticThird(previous,distance){
  return previous?distance>.75:distance>1.06;
}
export const jumpDuration=.68;
export function jumpHeight(t){
  if(t<=0||t>=jumpDuration)return 0;
  const u=t/jumpDuration;
  return 4*.70*u*(1-u);
}
const saturate=(x)=>Math.max(0,Math.min(1,x));
const ease=t=>{const v=saturate(t);return v*v*(3-2*v);};
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,n)=>a.map(v=>v*n);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const unit=v=>mul(v,1/(Math.hypot(...v)||1));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

// Rotate a rigid segment about its actual joint. No shear and no face-by-face
// deformation: sleeves, wrist accessories and palms keep their normal thickness.
export function orientSegment(from,to,restAxis,newAxis){
  const a=unit(restAxis),b=unit(newAxis),c=Math.max(-1,Math.min(1,dot(a,b))),n=cross(a,b);
  if(c>.999999)return (x,y,z)=>[x+to[0]-from[0],y+to[1]-from[1],z+to[2]-from[2]];
  if(c<-.999999){
    const k=unit(cross(a,Math.abs(a[2])<.85?[0,0,1]:[1,0,0]));
    return (x,y,z)=>{const v=sub([x,y,z],from);return add(to,sub(mul(k,2*dot(v,k)),v));};
  }
  return (x,y,z)=>{
    const v=sub([x,y,z],from),p=cross(n,v);
    return add(to,add(v,add(p,mul(cross(n,p),1/(1+c)))));
  };
}

export function armChain(root,restElbow,restHand,goal,hint){
  const upper=sub(restElbow,root),lower=sub(restHand,restElbow);
  const a=Math.hypot(...upper),b=Math.hypot(...lower),reach=sub(goal,root),direction=unit(Math.hypot(...reach)>.001?reach:upper);
  const d=Math.max(Math.abs(a-b)+.14,Math.min(a+b-.12,Math.hypot(...reach)));
  const along=(a*a+d*d-b*b)/(2*d),alt=Math.sqrt(Math.max(0,a*a-along*along));
  let bend=sub(hint,mul(direction,dot(direction,hint)));
  if(Math.hypot(...bend)<.01)bend=cross(direction,[0,0,1]);
  const elbow=add(root,add(mul(direction,along),mul(unit(bend),alt))),hand=add(root,mul(direction,d));
  return {elbow,hand,upper:orientSegment(root,root,upper,sub(elbow,root)),lower:orientSegment(restElbow,elbow,lower,sub(hand,elbow))};
}
export function welcomeArm(pivotX,shoulder,elbow,phase,weight=1){
  const upperAngle=1.54*weight,lowerAngle=(2.83+.34*Math.sin(phase))*weight;
  const turn=(angle)=>[Math.sin(angle),-Math.cos(angle),0];
  const root=[pivotX,shoulder,0],restElbow=[pivotX,elbow,0];
  const joint=add(root,mul(turn(upperAngle),shoulder-elbow));
  return {root,joint,upper:orientSegment(root,root,[0,-1,0],turn(upperAngle)),
    lower:orientSegment(restElbow,joint,[0,-1,0],turn(lowerAngle))};
}
export function makePose({walking=false,frame=0,crouch=0,running=false,airborne=false,emote=null,holding=false,ticket=false},hip,knee,shoulder,ankle=4){
  const id=emote?.id,p=emote?.progress??0,time=(emote?.elapsed??0)/1000;
  const dance=danceMotion(emote);
  const pair=id==="sidewalk"||id==="hands"||id==="hug";
  const fade=id==="sit"?ease(time*4.35):pair?ease((time-.13)*4.25)*(id==="hug"?ease((1-p)*6):1):ease(p*6)*ease((1-p)*5);
  const floor=id==="floorlaugh"?ease(p*3.65)*ease((1-p)*4.7):0;
  const sit=id==="sit"?fade:0, laughter=id==="laugh"?fade:0, support=Math.max(sit,floor);
  const down=saturate(crouch)*(1-support)*(1-(dance?.weight??0));
  const stride=walking&&!airborne&&!sit&&!floor&&!dance?Math.sin(frame*2*Math.PI/strideFrames)*(running?1.3:1)*(1-down*.62):0;
  const lift=airborne&&!dance?1:0;
  const kneelHip=2.53+(hip-knee)*.89;
  const hipDrop=down*5.3+lift*.7+sit*(hip-seatedHip)+floor*(hip-kneelHip)+(dance?.dip??0), hipBack=-down*2.3-sit*.86-floor*1.30;
  const embrace=id==="hug"?fade*(emote.contact??1)*.115:0;
  const tip=floor*(1.37+.038*Math.sin(time*13))+laughter*(.15+.08*Math.sin(time*15))+embrace+(dance?.lean??0);
  const turn=Math.max(-1.19,Math.min(floor?1.44:1.19,tip+down*.24));
  const upper=(x,y,z)=>{
    const high=y-hip;
    return [x+(dance?.sway??0)*(1+high*.009),hip+high*Math.cos(turn)-z*Math.sin(turn)-hipDrop+laughter*Math.sin(time*17)*.7,
      z*Math.cos(turn)+high*Math.sin(turn)+hipBack];
  };
  const leg=side=>{
    const [dx,dy,dz]=dance?.feet(side)??[0,0,0];
    return (x,y,z)=>{
    const v=saturate((hip-y)/hip), mid=(hip-knee)/hip;
    const bend=v<=mid?v/mid:(1-v)/(1-mid);
    const swing=side*stride;
    return [x+(dance?.sway??0)*(1-v)+dx*v,y-hipDrop*(1-v)+Math.max(0,swing)*2.6*v**1.85+lift*(1.45+side*.61)*v+dy*v,
      z+hipBack*(1-v)+down*4.1*bend+swing*5.9*v+lift*(side*2.8*v+2.1*bend)+dz*v];
    };
  };
  const seatLeg=(side,x)=>{
    const a=hip-knee,b=knee-ankle,reach=a+b;
    const restHip=[x,hip,0],restKnee=[x,knee,0],restAnkle=[x,ankle,0],downAxis=[0,-1,0];
    const root=[x,hip-hipDrop,hipBack];
    if(floor){
      // Bend into a kneel with the shins trailing. Both bones stay rigid;
      // the shoe rotates at the ankle rather than being pushed into the floor.
      const axis=unit(mix(downAxis,[side*.096,-.89,.446],floor));
      const joint=add(root,mul(axis,a)),rise=Math.max(-b,Math.min(b,ankle-joint[1]));
      const heel=[joint[0],joint[1]+rise,joint[2]-Math.sqrt(Math.max(0,b*b-rise*rise))];
      const thigh=orientSegment(restHip,root,downAxis,sub(joint,root));
      const calf=orientSegment(restKnee,joint,downAxis,sub(heel,joint));
      const swivel=(side||1)*Math.PI*floor;
      const flatFoot=orientSegment(restAnkle,heel,[0,0,1],[Math.sin(swivel),0,Math.cos(swivel)]);
      const foot=(u,v,z)=>mix(flatFoot(u,v,z),calf(u,v,z),ease((v-ankle-.55)/1.7));
      return {thigh,calf,foot,flatFoot,joint};
    }
    const spread=side*support*(1.46+floor*.53),rise=ankle-root[1];
    const stride=Math.min(Math.sqrt(Math.max(0,reach*reach-rise*rise-spread*spread))*.997,reach*support*(.76+.065*floor));
    const sole=[x+spread,ankle,hipBack+stride],aim=sub(sole,root),dist=Math.hypot(...aim)||1,axis=unit(aim);
    const along=(a*a+dist*dist-b*b)/(2*dist),liftKnee=Math.sqrt(Math.max(0,a*a-along*along));
    const hint=[side*.18,1,.63],bend=unit(sub(hint,mul(axis,dot(hint,axis))));
    const bentKnee=add(root,add(mul(axis,along),mul(bend,liftKnee)));
    const thigh=orientSegment(restHip,root,downAxis,sub(bentKnee,root));
    const calf=orientSegment(restKnee,bentKnee,downAxis,sub(sole,bentKnee));
    const flatFoot=orientSegment(restAnkle,sole,[0,0,1],[side*.22*support,0,1]);
    const foot=(u,v,z)=>mix(flatFoot(u,v,z),calf(u,v,z),ease((v-ankle-.55)/1.7));
    return {thigh,calf,foot,flatFoot,joint:bentKnee};
  };
  const fabricRig=support?seatLeg(0,0):null;
  const seatSkirt=(x,y,z)=>{
    const depth=Math.max(0,hip-y),spread=1+support*ease(depth/(hip-knee))*.14;
    const neutral=[x,y-hipDrop,z+hipBack];
    if(!fabricRig)return neutral;
    // The waist stays attached; the fabric then follows the lap and drapes
    // across the calves for longer skirts instead of folding inside out.
    const a=fabricRig.thigh(x*spread,y,z),b=fabricRig.calf(x*spread,y,z);
    const drape=mix(a,b,ease((knee-y+.55)/1.1));
    const fitted=mix(neutral,drape,ease(depth/3.3));
    const shortHem=1-ease((depth-(hip-knee)*.93)/((hip-knee)*.58));
    const lap=sit*ease((z+.78)/4.70)*ease(depth/5.80)*shortHem;
    fitted[2]+=3.1*lap;fitted[1]+=.63*lap;
    fitted[1]=Math.max(.28,fitted[1]);
    return fitted;
  };
  const posedArm=(side,pivotX,elbow)=>{
    const root=[pivotX,shoulder,0],tip=[pivotX-side*.55,elbow-6.3,.35];
    let target,hint=[side*.68,-.91,.30],weight=fade;
    if(dance){
      const [reach,elevation,forward]=dance.arm(side);
      target=[pivotX+side*reach,shoulder+elevation,forward];weight=dance.weight;hint=[side*.85,-.64,.38];
    }else if(id==="wave"&&side===1&&fade>.002){
      const rig=welcomeArm(pivotX,shoulder,elbow,time*9,fade);
      return {upper:(...v)=>upper(...rig.upper(...v)),lower:(...v)=>upper(...rig.lower(...v)),joint:upper(...rig.joint),shoulder:true};
    }else if(id==="pinata"&&side===RIGHT_GRIP){
      const stroke=ease((p-.17)/.30), follow=ease((p-.64)/.34);
      target=[pivotX+1.4+stroke*4.9,shoulder+3.8-stroke*11.2,3.9+stroke*8.1];
      weight=1-.31*follow;hint=[-.8,-.22,.76];
    }else if(id==="photoHands"){
      target=[pivotX+side*2.9,shoulder+9.5,3.1];weight=1;hint=[side*.97,-.27,.32];
    }else if(id==="photoWave"||id==="photoStar"||id==="photoTogether"||id==="photoCheers"||id==="photoHighFive"||id==="photoHeart"){
      const inner=emote.side??1;
      if(id==="photoWave"&&side===RIGHT_GRIP)target=[pivotX+side*3.1,shoulder+9.8,3.65];
      if(id==="photoStar")target=[pivotX+side*6.0,shoulder+5.0,3.8];
      if(id==="photoTogether")target=[pivotX+side*(emote.role===1?2.2:5.0),shoulder+(emote.role===1||inner!==side?8.5:.78),3.3];
      if(id==="photoCheers")target=[pivotX+side*4.2,shoulder+6.8,4.7];
      if(id==="photoHighFive"&&side===inner)target=[pivotX+side*7.8,shoulder+5.05,4.45];
      if(id==="photoHeart")target=emote.group?(side===inner?[pivotX+side*6.65,shoulder+8.05,6.7]:[pivotX+side*.35,elbow+.22,5]):
        [side*2.28,shoulder+4.97,8.7];
      weight=1;hint=[side*.86,-.39,.49];
    }else if(id==="sing"){
      const beat=Math.sin(time*Math.PI*1.65),pulse=Math.sin(time*Math.PI*3.3);
      target=side===RIGHT_GRIP?[-2.15,shoulder+3.31+.40*pulse,8.05]:
        [pivotX+3.93+beat*3.21,shoulder-.1+beat*4.60,4.5+1.72*pulse];
      weight=.96;hint=[side*.82,-.62,.36];
    }else if(id==="sparkWave"&&side===RIGHT_GRIP){
      const sweep=Math.sin(p*Math.PI),wave=Math.sin(p*2*Math.PI);
      target=[pivotX+side*(1.8+wave*4.2),elbow+.80+sweep*9.2,7.15+wave*2.1];weight=.97;hint=[side*.70,-.57,.55];
    }else if(id==="ticketGive"&&side===LEFT_GRIP){
      const reach=Math.sin(Math.PI*p);
      target=[pivotX+side*(2.2-reach*.58),elbow+1.80+reach*3.2,7.6+reach*3.6];weight=.995;
    }else if((id==="give"||id==="receive")&&side===RIGHT_GRIP){
      const reach=ease(p/.26)*(1-ease((p-.62)/.38));
      target=mix([pivotX+.96,elbow+.36,6.0],[pivotX+3.45,shoulder-3.29,11.2],reach);
      weight=.90+.10*reach;hint=[-1,-.52,.25];
    }else if(id==="eat"&&side===RIGHT_GRIP){
      const lift=ease(p/.26)*(1-ease((p-.57)/.42));
      target=mix([pivotX+1.1,elbow+.42,6.35],[-1.58,shoulder+5.76,6.43],lift);
      weight=.91+.085*lift;hint=[-.90,-.88,.26];
    }else if(id==="kiss"&&side===1){
      const cast=ease((p-.32)/.24);
      target=mix([1.35,shoulder+6.25,6.65],[pivotX*.56,shoulder+.72,11.72],cast);
      weight=ease(p/.24)*(1-ease((p-.69)/.30));
      hint=[.88,-1,.16];
    }else if(sit){
      target=[pivotX+side*.35,elbow-2.1,8.0];
    }else if(floor){
      const slap=side===1?Math.max(0,Math.sin(time*13))**1.7*6.0:0;
      const dy=1.40+slap-hip+hipDrop,dz=side===1?12.8:11.55;
      target=[pivotX+side*1.65,hip+dy*Math.cos(turn)+dz*Math.sin(turn),dz*Math.cos(turn)-dy*Math.sin(turn)];
      weight=floor;
    }else if(laughter){
      target=[pivotX-side*3.5,elbow-.2+Math.sin(time*17)*.8,5.5];
    }else if(pair&&(id==="hug"||emote.side===side)){
      target=emote.goals?.[side]??(id==="hug"?[pivotX+side*1.05,elbow+3.2,12]:
        [pivotX+side*(id==="hands"?10.23:10.86),elbow+(id==="hands"?-4.3:emote.leader?7.7:1),id==="sidewalk"?-1.2:1.24]);
      if(id==="hug"&&emote.goals?.[side]){
        const [x,y,z]=target,c=Math.cos(embrace),s=Math.sin(embrace);
        target=[x,hip+(y-hip)*c+z*s,z*c-(y-hip)*s];
      }
      weight*=emote.contact??1;
      hint=id==="hug"?[side*1,-.22,.04]:id==="sidewalk"?[side*.42,emote.leader?.64:-.74,-.48]:[side*.24,-1,.55];
    }else if(holding&&side===RIGHT_GRIP||ticket&&side===LEFT_GRIP){
      target=[pivotX+side*(side===RIGHT_GRIP?3.14:2.0),elbow+(side===RIGHT_GRIP?3.25:1.90)+(walking?stride*.72:0),6.84];
      weight=.985;hint=[side*.72,-.74,.36];
    }
    if(ticket&&side===LEFT_GRIP&&!target){
      target=[pivotX+side*1.8,elbow+1.65,6.4];weight=.92;
    }
    if(!target||weight<.005)return null;
    const rig=armChain(root,[pivotX,elbow,0],tip,mix(tip,target,weight),hint);
    return {upper:(...v)=>upper(...rig.upper(...v)),lower:(...v)=>upper(...rig.lower(...v)),joint:upper(...rig.elbow)};
  };
  const arm=(side,pivotX,elbow)=>(x,y,z)=>{
    const [px,py,pz]=upper(x,y,z), reach=Math.max(0,shoulder-y);
    const turn=side*stride*.33-down*.27-lift*.43;
    return [px,py+reach*(1-Math.cos(turn)),pz-Math.sin(turn)*reach+down*Math.max(0,reach-6)*.17];
  };
  return {leg,arm,posedArm,upper,seat:support,seatLeg,seatSkirt,active:Boolean(walking||down||lift||emote)};
}
