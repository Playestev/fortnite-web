import { danceMotion } from "./islandDances.mjs";
import { LEFT_GRIP,RIGHT_GRIP } from "./islandMotion.mjs";

const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>{const x=clamp(n);return x*x*(3-2*x);};
const arm=(x=0,y=0,roll=0,size=1)=>({x,y,roll,size});
const weight=(a,q)=>arm(a.x*q,a.y*q,a.roll*q,1+(a.size-1)*q);

export function firstPersonGesture(pose,reduced=false){
  const {id,elapsed=0,progress=0,side=1,contact=1,leader}=pose??{},p=clamp(progress),t=elapsed/1000;
  if(!id)return null;
  const time=reduced?0:t,wave=Math.sin(time*12),raised=ease(p*6)*ease((1-p)*6),pair=ease(contact);
  const dance=danceMotion(reduced?{...pose,progress:.34,elapsed:960}:pose);
  if(dance){
    const hand=side=>{const [reach,y,forward]=dance.arm(side);return weight(arm(side*(52-reach*6+forward*4),-46-y*11,side*(7+reach)),dance.weight*(reduced?.40:1));};
    return {left:hand(LEFT_GRIP),right:hand(RIGHT_GRIP)};
  }
  if(id==="sing"){
    const lead=Math.sin(time*Math.PI*1.65),tip=Math.sin(time*Math.PI*3.3);
    return {left:arm(66+43*lead,-111-62*lead,16+25*tip,1.02),right:arm(-106,-104-7*tip,-13+tip*4,1.04)};
  }
  if(id==="sparkWave")return {left:arm(5,-4),right:weight(arm(-69+63*Math.sin(p*Math.PI*2),-165-47*wave,28*wave,1.02),raised)};
  if(id==="ticketGive")return {left:weight(arm(100,-75,-12,1.08),raised),right:arm(-4)};
  if(id==="wave")return {left:arm(3,-4),right:weight(arm(-118,-226,-17+wave*13,1.08),raised)};
  if(id==="sit")return {left:weight(arm(75,-16,-6,.92),ease(t*4)),right:weight(arm(-75,-16,6,.92),ease(t*4))};
  if(id==="kiss"){
    const out=ease((p-.32)/.23),up=ease(p/.24)*(1-ease((p-.68)/.3));
    return {left:arm(8,-5),right:weight(arm(-147+out*33,-132-50*out,-15+17*out,1-.04*out),up),heart:p>.36&&p<.88?clamp((p-.36)/.52):null};
  }
  if(id==="laugh")return {left:weight(arm(100,-95+7*wave,20),raised),right:weight(arm(-97,-107-7*wave,-18),raised),laugh:raised};
  if(id==="floorlaugh"){
    const slap=reduced?0:Math.max(0,Math.sin(time*14))**2;
    return {left:weight(arm(128,-81,-6,1.07),raised),right:weight(arm(-94,-62-117*slap,12+slap*12,1.12),raised),laugh:raised};
  }
  if(id==="hug"){
    const hug=pair*ease((1-p)*5),wrap=ease((t-.46)*3.7);
    return {left:weight(arm(53+65*wrap,-166-18*wrap,-16,1.12),hug),right:weight(arm(-54-65*wrap,-166-23*wrap,18,1.12),hug)};
  }
  if(id==="hands"||id==="sidewalk"){
    const left=side>0,hands=id==="hands",height=hands?-124:leader?-189:-134;
    const reach=weight(arm(left?123:-123,height+(reduced?0:pose.walking?wave*7:0),left?13:-13,1.07),pair);
    return {left:left?reach:arm(),right:left?arm():reach,grip:hands&&pair>.18?{left,opacity:pair}:null};
  }
  return null;
}

export function firstPersonViewEffect(pose,reduced=false){
  if(!pose)return {drop:0,pull:0,nod:0};
  const p=pose.progress,t=pose.elapsed/1000,contact=ease(pose.contact??0),wave=reduced?0:Math.sin(t*16);
  const active=ease(p*5)*ease((1-p)*5);
  if(pose.id==="hug")return {drop:.02*contact,pull:.55*contact,nod:.04*contact};
  if(pose.id==="floorlaugh")return {drop:(.61+.021*wave)*active,pull:0,nod:(.11+.012*wave)*active};
  if(pose.id==="laugh")return {drop:Math.max(0,(.072+wave*.027)*active),pull:0,nod:wave*.013*active};
  return {drop:0,pull:0,nod:0};
}
