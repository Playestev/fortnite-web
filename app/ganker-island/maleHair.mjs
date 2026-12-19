import { shade } from "./wardrobe.mjs";

// Crown height, side fade, wave, front drop, back drop, and sweep by cut.
const cuts=[
  null,
  [1.65,.74,1.35,1.7,8.5,.9], // Mullet
  [1.02,.85,.22,.22,1.7,1.55], // Side part
  [1.62,.64,1.4,.73,2.4,.5], // Wavy fade
  [.57,.83,.35,1.65,1.1,0], // French crop
  [1.05,.13,1.45,2.55,4.2,.3], // Wavy fringe
  [1.36,.56,1.5,1.6,1.6,.6], // Mid fade
  [.28,.93,.12,.12,.55,0], // Buzz high fade
  [.64,.22,.32,.10,3.7,-.9], // Bun
  [1.31,.97,.41,-.22,1.15,.6], // High quiff fade
  [1.55,.39,1.41,2.05,2.1,1.5], // Textured fringe
  [1.00,.03,1.12,1.05,10.4,1.8], // Long layers
  [1.19,.24,.42,2.9,3.9,0], // Curtains
  [1.48,.76,1.57,1.2,4.8,.3], // Curly burst fade
  [.86,.70,.38,2.1,2.45,0], // Textured bowl
  [1.74,.89,.28,-.42,1.1,1.59],
  [.86,.60,.18,-.35,2.65,-.75],
  [1.52,.49,1.28,1.30,1.9,.78],
  [1.09,.19,.88,1.27,4.5,1.08],
  [.69,.20,.16,-.42,4.9,-.60],
];

export function maleHairMesh(id,h,base,put,plate,bottom=base){
  if(!cuts[id])return;
  const [volume,fade,wave,drop,tail,sweep]=cuts[id];
  const dark=shade(base,.66), mids=shade(base,.84), shine=shade(base,1.30);
  const lowerDark=shade(bottom,.69),lowerMid=shade(bottom,.88);
  put(0,h+4.37,0,12.55,2.5,10.65,base);
  put(0,h+5.48,-.28,11.30,1.0+volume,10.1,base);
  put(0,h+6.05+volume*.35,-.5,8.8,.60,8.55,shade(base,1.11));
  const sideHeight=3.8-fade*2.9;
  for(const s of [-1,1]){
    put(s*5.72,h+3.45-sideHeight*.37,-.35,1.36,sideHeight,8.9,lowerMid);
    if(fade>.4)put(s*6.0,h+2.75-sideHeight*.52,-.32,.89,.48,8.2,shade(bottom,1.10));
    if(fade<.25)put(s*(id===11?6.0:5.8),h+(id===11?-1.5:.75),-2.30,2.1,id===11?9.1:5.15,5.1,lowerDark);
    for(let j=0;j<6;j++){
      const z=-3.7+j*1.34;
      put(s*6.39,h+2.7-sideHeight*.28+(j%2)*.27,z,.15,.28,.94,j%2?shade(bottom,1.16):lowerDark);
    }
  }
  const backHeight=tail*.64+1;
  put(0,h+3.7-backHeight*.36,-4.82,10.2,backHeight,2.05,lowerMid);
  if(tail>3){
    for(let i=0;i<5;i++){
      const y=h+1.1-tail*.54+(i%2)*.62;
      put((i-2)*1.96,y,-5.40,2.5,tail*.62,1.52,i%2?bottom:lowerDark);
      put((i-2)*1.96+.35,y+.28,-6.20,.45,tail*.44,.23,shade(bottom,1.19));
    }
  }
  if(id===8){
    put(.28,h+6.2,-5.22,4.65,3.7,3.85,dark);
    put(.28,h+7.21,-5.59,3.65,2.56,3.65,base);
    put(.14,h+7.60,-6.15,2.40,1.3,2.63,shine);
  }
  if(id===7){
    for(let i=0;i<13;i++)put(((i%5)-2)*1.97,h+5.97+(i%2)*.12,-3.2+Math.floor(i/5)*2.36,1.16,.24,1.43,i%3===1?shine:mids);
    for(const side of [-1,1])for(let i=0;i<5;i++)put(side*(6.37-.045*(i%3)),h+2.89+(i%3)*.42,-3.29+i*1.62,.21,.29,.47,i%2?lowerDark:lowerMid);
    return;
  }
  for(let i=0;i<7;i++){
    const x=(i-3)*1.70;
    if(id===12&&i===3)continue;
    const ripple=(i%3===1?1:-.53)*wave;
    const y=h+4.97-ripple*.65-drop*.48+Math.abs(x)*.105;
    const lean=sweep*(i/6+.40);
    plate([[x-1.08,y+2.0],[x+1.1+lean,y+2.3],[x+.78+lean,y+.52],
      [x-.65+lean,y-.58-drop*.25],[x-1.27,y+.5]],5.70+(.06*(i%3)),1.4,i%3===0?shine:i%3===1?base:mids);
    put(x+lean*.5,h+6.09+volume*.38+ripple*.40,2.65-(i%3)*.91,1.77,.81+wave*.35,4.80,i%3===1?shine:base);
    put(x+lean*.5+.38,h+6.59+volume*.38+ripple*.40,2.12-(i%3)*.91,.56,.35+wave*.35,2.90,i%2?shine:shade(base,1.15));
    const backY=h+5.8+volume*.32+ripple*.25;
    put(x+.25,backY,-3.18-(i%2)*.31,.43,.42,2.54,i%2?mids:shine);
  }
  if(id===12)for(const s of [-1,1]){
    plate([[s*.30,h+6],[s*3,h+6.2],[s*5.5,h+4.2],[s*5.6,h+1.1],[s*3.4,h+2.4],[s*1.6,h+4.5]],6.01,1.35,base);
    plate([[s*.75,h+5.7],[s*3.1,h+5.8],[s*4.85,h+3.9],[s*3.75,h+4.1]],6.11,.26,shine);
  }
  if(id===13)for(const s of [-1,1]){
    put(s*6.53,h+2.74,1.15,.35,1.25,2.05,lowerDark);
    put(s*6.48,h+3.35,-.80,.33,.82,2.2,lowerMid);
    put(s*5.8,h+2.8,-4.3,1.4,1.65,2.2,bottom);
  }
  if(id===14)put(0,h+3.71,5.76,10.7,.63,.98,mids);
  if(id===15||id===16||id===19){
    for(let j=0;j<5;j++){
      const x=-4.3+j*1.7,y=h+(id===15?6.7:6.1)+j*.11;
      plate([[x-.49,y-.8],[x+.44,y-.8],[x+1.48,y+1.4],[x+.24,y+1.48]],5.77,4.0,j%2?shine:mids);
    }
    if(id===15)put(-2.8,h+7.05,.85,.49,.44,7.5,shine);
    if(id===19){
      put(0,h+.78,-6.36,5.0,3.3,3.4,lowerDark);
      put(.26,h+1.14,-6.95,4.19,2.3,2.75,bottom);
      put(-.48,h+1.57,-8.14,1.52,.45,.45,shade(bottom,1.24));
    }
  }
  if(id===17)for(let i=0;i<5;i++){
    const x=(i-2)*2.22,y=h+5.7+(i%3)*.37;
    plate([[x-1,y],[x+.95,y],[x+1.55,y+2.23],[x+.15,y+1.18]],4.7+i%2,.85,i%2?shine:base);
  }
  if(id===18)for(const s of [-1,1])put(s*6.22,h+.04,-2.12,1.15,3.92,4.16,bottom);
  if(id===2||id===9)put(-2.65,h+6.32,1.30,.48,.36,7.1,shine);
  if(id===4)put(0,h+4.1,5.61,10.3,.58,.70,mids);
  if(id===11)for(const s of [-1,1]){
    put(s*6.4,h-3.8,-3.0,1.45,7.8,4.5,base);
    put(s*6.82,h-1.85,-2.64,.62,5.21,2.8,shine);
  }
  if([2,9,15,16].includes(id)){
    // Hard parts and swept ridges give the combed cuts a sharper silhouette.
    const flow=id===16?-1:1,m=id===15?1.75:id===9?1.19:.38;
    const split=flow*(id===16?1.82:-2.89);
    put(split,h+5.95,-.1,.45,.32,9.3,dark);
    for(let i=0;i<7;i++){
      const x=flow*(-2.07+i*.92),y=h+6.27+m+(i%3)*.18;
      for(let j=0;j<3;j++)put(x+flow*j*.34,y-j*(id===15?.38:.24),3.72-j*1.68,
        .83-j*.095,.47+j*.08,2.44,i%3?base:shine);
    }
    if(id===2||id===16)plate([[split+.13,h+5.55],[split+.43,h+5.50],[split+.14,h+4.48],[split-.14,h+4.50]],6.023,.18,shade(lowerMid,.80));
  }else if([3,5,6,10,13,17].includes(id)){
    const swoop=id===10?.86:id===5?.32:.59,small=id===6||id===17;
    for(let i=0;i<8;i++){
      const x=(i-3.5)*(small?1.32:1.47),z=(i%3)*1.62-.14;
      const y=h+5.57+volume*.76+Math.sin(i*(id===13?1.47:.92)+id)*swoop;
      const r=(small?.73:1.10)+(i%3)*.14;
      put(x,y,z,r*1.54,r*.94,1.78+r,i%3===1?lowerMid:base);
      put(x+.17,y+.43,z+.30,r*.84,.38+r*.14,1.11,i%2?shine:shade(base,1.14));
      if(id===5||id===13||id===17)plate([[x-.53,y-.12],[x+.74,y+.15],[x+.30,y-1.06],[x-.28,y-.63]],5.91+(i%3)*.066,.76,i%2?base:mids);
    }
  }else if([1,11,12,18].includes(id)){
    for(const s of [-1,1])for(let j=0;j<3;j++){
      const x=s*(3.4+j*.83),back=-4.86-(j%2)*.73,drop=(id===11?6.4:id===1?4.84:3.00)+j*.37;
      put(x,h+2.28-drop*.50,back,1.53,drop,1.4,j%2?bottom:lowerMid);
      put(x+s*.26,h+2.05-drop*.36,back-.71,.41,drop*.58,.28,j%2?lowerDark:shade(bottom,1.23));
    }
    if(id===12)put(0,h+6.18,3.54,.85,.46,4.57,dark);
  }else if(id===14||id===4){
    const y=h+(id===14?3.44:4.03);
    for(let i=0;i<9;i++){
      const x=(i-4)*1.16,edge=id===14?Math.abs(i-4)*.15:((i+1)%3)*.21;
      put(x,y+edge,5.81+(i%2)*.045,.86,.67+(i%3)*.20,.96,i%3?mids:shine);
    }
  }else if(id===8||id===19){
    for(const s of [-1,1])for(let j=0;j<4;j++){
      put(s*(4.8-j*.62),h+5.73+.19*j,-.92-j*.91,.49,.36,5.0,j%2?lowerMid:shine);
    }
    if(id===8)put(.28,h+6.22,-5.32,3.88,.48,3.97,lowerDark);
  }
}
