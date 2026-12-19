// Original pixel-avatar choreography. Cues are in body space, so sleeves and
// accessories follow the same joint rig as normal movement and social gestures.
export const danceEmotes=Object.freeze([
  {id:"danceGriddy",es:"Get Griddy",en:"Get Griddy",ms:3780},
  {id:"danceSwitch",es:"Jabba Switchway",en:"Jabba Switchway",ms:3940},
  {id:"danceRitmo",es:"Ritmazo",en:"Ritmazo",ms:4130},
  {id:"dancePlan",es:"Plan Malvado",en:"Evil Plan",ms:3790},
  {id:"danceHips",es:"Caderas",en:"Hips",ms:4400},
  {id:"danceMix",es:"Remix Hotline / Bangarang",en:"Hotline / Bangarang Remix",ms:4650},
  {id:"danceSpin",es:"Giro 360°",en:"360° spin",ms:3150},
  {id:"danceJump",es:"Salto con una mano arriba",en:"One-hand jump",ms:2730},
]);
const ids=new Set(danceEmotes.map(item=>item.id));
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>{const p=clamp(n);return p*p*(3-2*p);};
const pop=(p,from,span)=>{const t=clamp((p-from)/span);return 4*t*(1-t);};
const TAU=2*Math.PI;

export function danceMotion(pose){
  if(!ids.has(pose?.id))return null;
  const p=clamp(pose.progress??0),t=(pose.elapsed??0)/1000,w=ease(p*9)*ease((1-p)*9);
  const beat=TAU*t*1.88,s=Math.sin(beat),c=Math.cos(beat),off=Math.sin(beat*.5);
  let yaw=0,hop=0,sway=0,dip=0,lean=0,left=[1,-5,5],right=[1,-5,5],feet=(side)=>[0,Math.max(0,s*side)*2.1,s*side*3.2];
  switch(pose.id){
    case "danceGriddy": {
      sway=1.06*s;dip=.48+.52*c;lean=.16; yaw=.19*s;
      const goggles=pop(p,.24,.26)*.93+pop(p,.67,.22);
      left=[2.1-4.2*goggles,-6+11*goggles+2*s,4.2+3*goggles];
      right=[2.1-4.2*goggles,-6+11*goggles-2*s,4.2+3*goggles];
      feet=side=>[side*.71,Math.max(0,s*side)*3.0,1.2+5.1*s*side];break;
    }
    case "danceSwitch": {
      const a=Math.sin(beat*.77);sway=2.16*a;dip=1.4*(1-Math.abs(a));yaw=.38*Math.sin(beat*.77+.36);
      left=[3.9+3.2*a,1.4-4.3*a,5];right=[3.9-3.2*a,1.4+4.3*a,5];
      feet=side=>[side*.75+2.4*a,Math.max(0,-side*a)*2.6,side*2.1*c];break;
    }
    case "danceRitmo": {
      sway=1.34*off;dip=.65*(1+c);yaw=.48*s;
      left=[5.9,-1.6+4.4*s,5+4*s];right=[5.9,-1.6-4.4*s,5-4*s];
      feet=side=>[side*(.8+1.1*c),Math.max(0,s*side)*2.3,s*side*3.6];break;
    }
    case "dancePlan": {
      const snap=ease(.5+.7*s);sway=.90*off;dip=1.65*(1-snap);yaw=-.25+.32*off;lean=.28*(1-snap);
      left=[-2.0,3.7+snap,8.3];right=[-3+snap*9,-2+6.1*snap,8.1-snap*1.2];
      feet=side=>[side*(1.23+.78*snap),side===1?2.9*snap:.15,side*(1.25+c*1.6)];break;
    }
    case "danceHips": {
      sway=2.45*off;dip=.8*(1+s);yaw=.45*Math.sin(beat*.5+.42);
      left=[.48+2.6*off,-7+.83*c,3];right=[.48-2.6*off,-6.5+1.2*c,3.6];
      feet=side=>[side*1.65,Math.max(0,side*off)*1.0,s*side*1.35];break;
    }
    case "danceMix": {
      const lift=pop(p,.49,.21)+pop(p,.72,.19);hop=.28*lift;sway=1.43*s;dip=1.0*(1-lift);yaw=.42*s;
      left=[3.5+s*3.5,-2+9*lift,4];right=[1.7-s*3.2,5+4*lift,4.5+1.9*s];
      feet=side=>[side*(.88+1.34*lift),2.1*lift+Math.max(0,s*side)*2.5,side*2.34*c];break;
    }
    case "danceSpin": {
      const turn=ease((p-.13)/.72),step=Math.sin(TAU*turn*2);
      yaw=TAU*turn;dip=.60*pop(p,.02,.22);hop=.107*pop(p,.31,.32);sway=.65*step;
      left=[5.3+1.95*step,-1.8+3.5*step,4.6];right=[5.3-1.95*step,3.1-3.5*step,4.6];
      feet=side=>[side*(.73+.56*step),Math.max(0,side*step)*2.4,side*step*3.2];break;
    }
    case "danceJump": {
      const apex=pop(p,.20,.25)+pop(p,.53,.26);
      const reach=ease((p-.10)*12)*ease((.93-p)*9);
      hop=.59*apex;dip=1.73*(pop(p,.07,.15)+pop(p,.45,.075)+pop(p,.80,.16));yaw=.11*s;
      left=[3.2,-5+3.5*apex,3.58];right=[1.44+apex,8.1+3.3*reach,2.18];
      feet=side=>[side*.95,(3.4+1.25*side)*apex,apex*(1.7+side*3.5)];break;
    }
  }
  return {weight:w,yaw:pose.id==="danceSpin"?yaw:yaw*w,hop:hop*w,sway:sway*w,dip:dip*w,lean:lean*w,
    arm:side=>side<0?left:right,feet:side=>feet(side).map(v=>v*w)};
}
export const danceLift=pose=>danceMotion(pose)?.hop??0;
