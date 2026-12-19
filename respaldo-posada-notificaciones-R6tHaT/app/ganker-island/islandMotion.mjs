export const strideFrames=16;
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
export function welcomeArm(pivotX,shoulder,elbow,phase){
  const lift=1.64,c=Math.cos(lift),s=Math.sin(lift);
  const wrist=2.86+.34*Math.sin(phase),fc=Math.cos(wrist),fs=Math.sin(wrist);
  const length=shoulder-elbow,ex=pivotX+length*s,ey=shoulder-length*c;
  return (x,y,z)=>{
    const u=x-pivotX,v=y-shoulder,q=y-elbow;
    const blend=saturate((.72-q)/1.44);
    const bx=pivotX+u*c-v*s,by=shoulder+u*s+v*c;
    const fx=ex+u*fc-q*fs,fy=ey+u*fs+q*fc;
    return [bx+(fx-bx)*blend,by+(fy-by)*blend,z+Math.max(0,elbow-y)*.08];
  };
}
export function makePose({walking=false,frame=0,crouch=0,running=false,airborne=false,emote=null},hip,knee,shoulder,ankle=4){
  const down=saturate(crouch);
  const id=emote?.id,p=emote?.progress??0,time=(emote?.elapsed??0)/1000;
  const pair=id==="sidewalk"||id==="hands"||id==="hug";
  const fade=id==="sit"?ease(time*4.35):pair?ease((time-.13)*4.25)*(id==="hug"?ease((1-p)*6):1):ease(p*6)*ease((1-p)*5);
  const floor=id==="floorlaugh"?ease(p*3.65)*ease((1-p)*4.7):0;
  const sit=id==="sit"?fade:0, laughter=id==="laugh"?fade:0;
  const stride=walking&&!airborne&&!sit&&!floor?Math.sin(frame*2*Math.PI/strideFrames)*(running?1.3:1)*(1-down*.62):0;
  const lift=airborne?1:0;
  const hipDrop=down*5.3+lift*.7+sit*(hip-seatedHip)+floor*hip*.48, hipBack=-down*2.3-sit*.86-floor*1.4;
  const embrace=id==="hug"?fade*(emote.contact??1)*.115:0;
  const tip=floor*(.78+.085*Math.sin(time*15))+laughter*(.15+.08*Math.sin(time*15))+embrace;
  const upper=(x,y,z)=>{
    const high=y-hip, turn=Math.min(1.19,tip+down*.24);
    return [x,hip+high*Math.cos(turn)-z*Math.sin(turn)-hipDrop+laughter*Math.sin(time*17)*.7,
      z*Math.cos(turn)+high*Math.sin(turn)+hipBack];
  };
  const leg=(side)=>(x,y,z)=>{
    if(floor){
      const thigh=saturate((hip-y)/(hip-knee)), shin=saturate((knee-y)/knee);
      const bendFloor=floor*(thigh*(1-shin));
      return [x+side*floor*.8,y-hipDrop*(1-thigh)-bendFloor*(knee-1.1),z+hipBack*(1-thigh)+floor*(thigh*8-shin*12)];
    }
    const v=saturate((hip-y)/hip), mid=(hip-knee)/hip;
    const bend=v<=mid?v/mid:(1-v)/(1-mid);
    const swing=side*stride;
    return [x,y-hipDrop*(1-v)+Math.max(0,swing)*2.6*v**1.85+lift*(1.45+side*.61)*v,
      z+hipBack*(1-v)+down*4.1*bend+swing*5.9*v+lift*(side*2.8*v+2.1*bend)];
  };
  const seatLeg=(side,x)=>{
    const a=hip-knee,b=knee-ankle;
    const restHip=[x,hip,0],restKnee=[x,knee,0],restAnkle=[x,ankle,0],downAxis=[0,-1,0];
    const root=[x,hip-hipDrop,hipBack];
    const tibiaY=a*.59,tibiaX=side*1.95,ext=Math.sqrt(Math.max(1,a*a-tibiaY*tibiaY-tibiaX*tibiaX));
    const thighAxis=unit(mix(downAxis,[tibiaX/a,tibiaY/a,ext/a],sit));
    const bentKnee=add(root,mul(thighAxis,a));
    const lowerX=side*1.24,lowerY=Math.max(-b+.25,Math.min(b-.25,ankle-bentKnee[1]));
    const lowerZ=Math.sqrt(Math.max(.20,b*b-lowerX*lowerX-lowerY*lowerY));
    // During the descent the toes slide forward, staying on the cabin floor.
    const shinAxis=unit([lowerX*sit,lowerY,lowerZ*sit]);
    const sole=add(bentKnee,mul(shinAxis,b));
    const thigh=orientSegment(restHip,root,downAxis,sub(bentKnee,root));
    const calf=orientSegment(restKnee,bentKnee,downAxis,sub(sole,bentKnee));
    const flatFoot=orientSegment(restAnkle,[sole[0],ankle,sole[2]],[0,0,1],[side*.29*sit,0,1]);
    return {thigh,calf,foot:(u,v,z)=>v>ankle+1.25&&v<knee+.11?calf(u,v,z):flatFoot(u,v,z),flatFoot};
  };
  const seatSkirt=(x,y,z)=>{
    const depth=Math.max(0,hip-y), fold=Math.min(1,depth/9);
    const fabricHeight=seatedHip+Math.min(7.8,depth*.85)+Math.min(1,depth*.18)*Math.max(-1.1,z*.28);
    return [x*(1+sit*fold*.15),y+(fabricHeight-y)*sit,z+hipBack+Math.min(14,depth*.89)*sit];
  };
  const posedArm=(side,pivotX,elbow)=>{
    const root=[pivotX,shoulder,0],tip=[pivotX-side*.55,elbow-6.3,.35];
    let target,hint=[side*.68,-.91,.30],weight=fade;
    if(id==="kiss"&&side===1){
      const cast=ease((p-.32)/.24);
      target=mix([1.35,shoulder+6.25,6.65],[pivotX*.56,shoulder+.72,11.72],cast);
      weight=ease(p/.24)*(1-ease((p-.69)/.30));
      hint=[.88,-1,.16];
    }else if(sit){
      target=[pivotX+side*.35,elbow-2.1,8.0];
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
    }
    if(!target||weight<.005)return null;
    const rig=armChain(root,[pivotX,elbow,0],tip,mix(tip,target,weight),hint);
    return {upper:(...v)=>upper(...rig.upper(...v)),lower:(...v)=>upper(...rig.lower(...v)),joint:upper(...rig.elbow)};
  };
  const arm=(side,pivotX,elbow)=>(x,y,z)=>{
    const [px,py,pz]=upper(x,y,z), reach=Math.max(0,shoulder-y);
    const turn=side*stride*.33-down*.27-lift*.43;
    const u=saturate(reach/(shoulder-elbow+6.6));
    if(id==="wave"&&side===1){
      const waved=upper(...welcomeArm(pivotX,shoulder,elbow,time*9)(x,y,z));
      return [px+(waved[0]-px)*fade,py+(waved[1]-py)*fade,pz+(waved[2]-pz)*fade];
    }
    if(floor){
      const slap=side===1?Math.max(0,Math.sin(time*12))**2*5:0;
      return [px+u*side*2.9*floor,py+(1.1+slap-py)*u**1.65*floor,pz+u*floor*(8.2+side*.9)];
    }
    return [px,py+reach*(1-Math.cos(turn)),pz-Math.sin(turn)*reach+down*Math.max(0,reach-6)*.17];
  };
  return {leg,arm,posedArm,upper,seat:sit,seatLeg,seatSkirt,active:Boolean(walking||down||lift||emote)};
}
