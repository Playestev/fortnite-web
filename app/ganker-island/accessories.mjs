import { linkedLine,mixColor,torsoFront } from "./styleGeometry.mjs";
import { animalEarMesh,turtleShellMesh } from "./noveltyAccessories.mjs";
import { santaHatStyle } from "./holidayWardrobe.mjs";

export const accessoryGroups=[
  {key:"nk",label:"Cadenitas",crop:"neck",angle:.08,color:"jc",colorLabel:"Color de joyería",
    names:["Sin cadenita","Cadena fina","Solitario","Perla colgante","Medalla","Placa grabada","Capas dobles","Moño","Gargantilla","Collar de perlas"]},
  {key:"bg",label:"Bolsos",crop:"bag",angle:.39,color:"ac",colorLabel:"Color del bolso",
    names:["Sin bolso","Bolso estructurado","Mini bolso acolchado","Bandolera","Bolsa tejida","Mochila mini","Mochila de caparazón de tortuga"]},
  {key:"wr",label:"Pulseras y relojes",crop:"wrist",angle:.24,color:"jc",colorLabel:"Color de joyería",
    names:["Sin pulsera ni reloj","Pulsera de eslabones","Pulsera de perlas","Pulsera de cristales","Reloj clásico","Reloj rectangular"]},
  {key:"rg",label:"Anillos",crop:"wrist",angle:.24,color:"jc",colorLabel:"Color de joyería",
    names:["Sin anillo","Aro liso","Solitario de cristal","Anillo de perla"]},
  {key:"hd",label:"Cabello y cabeza",crop:"hat",angle:.46,color:"yc",colorLabel:"Color del accesorio",
    names:["Sin accesorio de cabeza","Gorra","Moño de satín","Pinza dorada","Diadema","Audífonos de diadema","Liga de tela",
      "Orejitas de gatito","Orejitas de perrito","Orejitas de hámster","Gorrito de Santa"]},
];
const bagColors=["","#352c36","#d7a2af","#795748","#c69d70","#a5a1bc","#72965b"];
const headColors=["","#29273a","#c888aa","#dfbd78","#6a586d","#c2c4d6","#d8aa9f","#6a4c6d","#ba7c51","#c28f5d","#c72942"];
export function accessoryDefaultColor(key,index){
  return key==="bg"?bagColors[index]||"#352c36":key==="hd"?headColors[index]||"#6a586d":"#e6c477";
}
export function hairTiePositions(body,style){
  if(body===1)return style===8?[[.28,6.2,-5.13]]:style===19?[[0,.96,-6.39]]:[];
  if(body!==2)return [];
  return ({21:[[-.92,7.57,-5.44]],22:[[-5.88,4.07,-.89],[5.88,4.07,-.89]],
    23:[[0,-.82,-5.42]],24:[[0,6.88,-5.43]]})[style]??[];
}

export function necklaceMesh(style,color,{bounds,neck,top,put,plate}){
  const {shoulder}=bounds,light=mixColor(color,"#ffffff",.59),dark=mixColor(color,"#292033",.34);
  const hood=top?.detail?.includes("hood"),choker=style===8,pearl=style===9;
  const size=choker?.84:pearl?.75:.64,spacing=pearl?.66:size*.88;
  const tone=choker?dark:pearl?"#ead9cb":color,glint=choker?color:pearl?"#fff5e5":light;
  const dx=hood?4.70:3.43+size*.61,dz=hood?5.63:3.36+size*.64;
  const ySide=Math.max(shoulder+.88,neck-(choker?1.03:1.26)),yBack=ySide-.30;
  const zAt=(x,y)=>{
    const cloth=Math.max(torsoFront(x,y,bounds,top?.tailored?.79:.41),hood?5.33:top?.detail?5.06:4.28);
    const t=Math.max(0,Math.min(1,(shoulder+1.38-y)/1.18));
    return 3.32+(cloth-3.32)*t+size*.60+.33;
  };
  // A round wire centered on a square neck runs through its corners.
  // Wrap the nape with a softened rectangle and leave the clasp outside it.
  const nape=Array.from({length:17},(_,i)=>{
    const a=Math.PI*i/16,s=Math.sin(a),c=Math.cos(a);
    return [dx*Math.sign(c)*Math.abs(c)**.28,ySide-.30*s,-dz*s**.28];
  });
  linkedLine(put,nape,pearl?tone:mixColor(tone,dark,.17),size,spacing,glint);
  put(0,yBack,-dz-.11,.80,.55,.42,light);
  put(.49,yBack-.19,-dz-.19,.40,.41,.23,color);

  function drape(center,sideDrop=0,widen=0){
    const xEnd=dx+widen,yEdge=ySide-.25-sideDrop,points=[];
    for(let i=0;i<=14;i++){
      const u=i/7-1,x=u*xEnd;
      const y=center+(yEdge-center)*Math.abs(u)**1.68;
      points.push([x,y,zAt(x,y)]);
    }
    const lead=(s)=>[[s*dx,ySide,0],[s*xEnd,ySide-sideDrop*.54,1.36],
      [s*xEnd,ySide-sideDrop-.10,2.78]];
    linkedLine(put,[...lead(-1),...points,...lead(1).reverse()],tone,size,spacing,glint);
    return zAt(0,center);
  }
  if(choker){
    const y=ySide-.48,z=drape(y);
    put(0,y-.03,z+.24,.71,.63,.36,light);
    return;
  }
  const len=style===1?2.14:style===6?4.65:style===9?2.63:style===7?3.0:3.82;
  const y=shoulder-len,linkDepth=drape(y);
  if(style===1||style===9)return;
  if(style===6){
    const y2=shoulder-1.82,z2=drape(y2,.09,.18);
    put(0,y2-.17,z2+.26,.62,.55,.26,light);
  }
  // Hold the pendant off the chest contour along its entire drop.
  const z=Math.max(linkDepth,zAt(0,y-.56),zAt(0,y-1.16));
  linkedLine(put,[[0,y,linkDepth],[0,y-.12,z+.14]],light,.35,.31,color);
  const pc=(height,width,c)=>put(0,y-height*.54,z+.26,width*1.38,height*1.2,.62,c);
  if(style===2){pc(.99,.90,dark);put(-.10,y-.43,z+.48,.58,.61,.28,"#e9f7ff");put(-.21,y-.24,z+.65,.27,.26,.11,"#fff7ec");}
  if(style===3){pc(.97,.92,"#f3dfcb");put(-.19,y-.28,z+.38,.35,.38,.28,"#fff8ed");}
  if(style===4||style===6){
    plate([[0,y+.07],[.83,y-.38],[.72,y-1.25],[0,y-1.56],[-.72,y-1.25],[-.83,y-.38]],z+.47,.67,color);
    put(-.19,y-.65,z+.56,.57,.54,.24,light);
  }
  if(style===5){pc(1.38,.91,dark);put(0,y-.65,z+.39,.72,1.15,.26,color);put(0,y-.60,z+.58,.35,.53,.13,light);}
  if(style===7){
    pc(.44,.50,light);
    for(const s of [-1,1])linkedLine(put,[[s*.22,y,z+.21],[s*.82,y+.27,z+.17],[s*.88,y-.21,z+.18],
      [s*.24,y-.14,z+.26],[s*.54,y-.69,z+.26]],color,.36,.28,light);
  }
}

const bagCuts=[null,[4.80,4.16,2.17,2.39],[3.93,3.36,1.88,2.49],
  [4.72,4.10,2.20,2.30],[5.04,5.46,2.29,2.96],[7.23,7.43,2.86,5.25],[9.69,10.48,3.83,5.81]];

export function bagMesh(style,color,{bounds,top,put,plate,mesh}){
  const {shoulder,hip,sw,waist}=bounds;
  const dark=mixColor(color,"#191522",.40),high=mixColor(color,"#f8ede1",.30),metal="#e9c986";
  const [width,height,d,lift]=bagCuts[style],shell=style===6,backpack=style===5||shell,tote=style===4,cross=style===3,mini=style===2;
  const topLimit=shoulder-(top?.detail?.includes("hood")?1.53:.63);
  const h=shell?Math.min(height,topLimit-hip-.25):height;
  const cx=backpack?0:Math.min(waist*(cross?.24:.28),sw*.5-1.68-width*.5);
  const cy=shell?Math.min(hip+lift,topLimit-h*.50):hip+lift;
  const topY=cy+h*.5,bottomY=cy-h*.5;
  const wire=mini?.46:tote?.62:backpack?.75:.65,pad=wire*.50+.22;
  const shoulderY=shoulder-.71,shoulderX=sw*(shell?.31:backpack?.33:.35);
  const frontAt=(x,y)=>Math.max(torsoFront(x,y,bounds,top?.tailored?.40:.19),top?.detail?4.60:4.10);
  const backAt=(x,y)=>top?.detail?.includes("hood")&&Math.abs(x)<3.75&&y>shoulder-1.13?-4.83:-3.93;
  const sideAt=(side,y)=>{
    const t=Math.max(0,Math.min(1,(shoulder-y)/(shoulder-hip)));
    return side*((sw+(waist-sw)*t)*.5+pad+.14);
  };
  // Keep the inner wall outside the whole contact patch, including the
  // broader torso/waist sliders. The bag and straps follow the upper pose.
  const nearCenter=Math.max(0,cx-width*.5);
  const samples=Array.from({length:13},(_,i)=>bottomY+h*i/12);
  const inner=backpack?Math.min(...samples.map(y=>backAt(0,y)))-.18:
    Math.max(...samples.map(y=>frontAt(nearCenter,y)))+.18;
  const z=inner+(backpack?-d*.5:d*.5),outer=inner+(backpack?-d:d);

  function drape(path,front){
    const points=[];
    for(let i=0;i<path.length-1;i++){
      const [a,b]=path[i],[c,e]=path[i+1],n=Math.max(1,Math.ceil(Math.hypot(c-a,e-b)/1.3));
      for(let j=0;j<=n;j++){
        if(i&&j===0)continue;
        const t=j/n,x=a+(c-a)*t,y=b+(e-b)*t;
        points.push([x,y,front?frontAt(x,y)+pad:backAt(x,y)-pad]);
      }
    }
    return points;
  }
  function shoulderLoop(x){
    return [[x,shoulderY,backAt(x,shoulderY)-pad],[x,shoulder+.30,-2.55],
      [x,shoulder+.45,-.33],[x,shoulder+.40,2.46],[x,shoulderY,frontAt(x,shoulderY)+pad]];
  }
  function aroundSide(x,y){
    return [[x,y,frontAt(x,y)+pad],[x,y,2.3],[x,y,0],[x,y,-2.15],[x,y,backAt(x,y)-pad]];
  }
  const strap=(pts)=>linkedLine(put,pts,mini?metal:dark,wire,mini?.46:.66,mini?"#ffe4ac":high);
  if(backpack){
    for(const s of [-1,1]){
      const x=s*shoulderX,yLow=hip+(shoulder-hip)*.32,sx=sideAt(s,yLow);
      const rearX=s*width*.28,rearY=topY-.39,lowX=s*width*.40,lowY=bottomY+.95;
      strap([[rearX,rearY,inner-.31],...drape([[rearX,rearY],[x,shoulderY]],false),
        ...shoulderLoop(x).slice(1),
        ...drape([[x,shoulderY],[x*.90,shoulder-4.15],[sx,yLow]],true).slice(1),
        ...aroundSide(sx,yLow).slice(1),...drape([[sx,yLow],[lowX,lowY]],false).slice(1),[lowX,lowY,inner-.32]]);
      put(x*.90,shoulder-4.15,frontAt(x*.90,shoulder-4.15)+pad+.26,.72,.67,.30,metal);
    }
    if(shell){
      turtleShellMesh(color,{width,height:h,cy,inner,depth:d,put,mesh});
      const handle=inner-.89;
      strap([[-1.17,topY-.66,handle],[-.84,topY-.09,handle],[.84,topY-.09,handle],[1.17,topY-.66,handle]]);
      return;
    }
  }else{
    const sx=cross?-shoulderX:shoulderX;
    const routeY=cross?topY-.14:topY+(shoulder-topY)*.31;
    const flank=sideAt(1,routeY);
    const a=cx+width*.38,b=cx-width*(cross?.26:.14);
    strap([[a,topY-.28,z],...drape([[a,topY-.28],[flank,routeY]],true),...aroundSide(flank,routeY).slice(1),
      ...drape([[flank,routeY],[sx,shoulderY]],false).slice(1),...shoulderLoop(sx).slice(1),
      ...drape([[sx,shoulderY],[cross?0:sx*.85,cy+(shoulder-cy)*.53],[b,topY-.30]],true).slice(1),
      [b,topY-.30,z]]);
    for(const x of [a,b])put(x,topY-.34,z+d*.37,.57,.68,.42,mini?"#ffe4ac":metal);
  }

  const shape=(w,height,y)=>{
    const l=cx-w*.5,r=cx+w*.5,t=y+height*.5,b=y-height*.5;
    const e=backpack?.88:cross||mini?.55:.36,lower=tote?.44:.13;
    return [[l+e,t],[r-e,t],[r,t-e],[r-lower,b+e],[r-lower-e,b],
      [l+lower+e,b],[l+lower,b+e],[l,t-e]];
  };
  plate(shape(width,h,cy),z+d*.5,d,dark);
  plate(shape(width-.30,h-.31,cy+.04),outer+(backpack?.03:.12),.24,color);
  if(backpack){
    const rear=mixColor(color,"#f8ede1",.23);
    put(0,cy-1.43,outer-.30,width*.73,2.45,.72,rear);
    put(0,cy-.87,outer-.66,width*.65,.32,.15,dark);
    put(.83,cy-1.02,outer-.78,.39,.63,.31,metal);
    strap([[-1.21,topY-.07,z],[-.83,topY+.53,z],[.83,topY+.53,z],[1.21,topY-.07,z]]);
  }else{
    if(cross||tote){
      put(cx,topY-.45,outer+.13,width*.86,.40,.23,cross?dark:high);
      if(cross)put(cx+.84,topY-.63,outer+.27,.43,.61,.28,metal);
    }else{
      plate([[cx-width*.45,cy+h*.32],[cx+width*.45,cy+h*.32],
        [cx+width*.39,cy+h*.07],[cx,cy-h*.06],[cx-width*.39,cy+h*.07]],outer+.29,.21,high);
      put(cx,cy-.24,outer+.40,.75,.59,.29,metal);
    }
    if(mini||tote)for(let j=0;j<3;j++)for(let k=-2;k<=2;k++){
      if((j+k+4)%2===0)put(cx+k*width*.15,cy-.57-j*.56,outer+.23,.50,.24,.16,mini?dark:high);
    }
  }
}

export function wristMesh(watch,ring,color,{x,y,width,depth,put,plate}){
  const light=mixColor(color,"#ffffff",.58),dark=mixColor(color,"#201723",.35);
  if(watch){
    const tone=watch===5?"#2b2331":watch===2?"#f4e6d8":color;
    const w=watch>=4?.98:.54;
    const path=Array.from({length:13},(_,i)=>{
      const a=i*Math.PI/6;
      return [x+Math.cos(a)*(width*.52),y,Math.sin(a)*(depth*.51)+.20];
    });
    linkedLine(put,path,tone,w,w*.96,watch===3?"#edf9fb":watch===2?"#fffbef":light);
    if(watch>=4){
      const z=depth*.53+.58,face=watch===4?"#faf1de":"#e9e6e1";
      if(watch===5)put(x,y,z,1.65,1.81,.60,color);
      else plate([[x-.64,y+.77],[x+.64,y+.77],[x+.94,y+.22],[x+.84,y-.60],
        [x,y-.96],[x-.79,y-.63],[x-.92,y+.21]],z+.33,.52,color);
      put(x,y,z+.34,1.18,1.29,.23,face);
      put(x,y+.10,z+.49,.16,.63,.14,dark);
      put(x+.17,y-.17,z+.52,.49,.15,.10,dark);
    }else if(watch===3){
      put(x,y,depth*.52+.63,.79,.66,.44,"#f1f8ff");
    }
  }
  if(ring){
    const cx=x+.73,cy=y-1.66,z=depth*.47+.50,face=ring===3?"#f6e8d9":ring===2?"#d8edf8":light;
    put(cx,cy,z,.95,.40,.72,dark);
    put(cx,cy,z+.34,.83,.29,.30,color);
    if(ring!==1){
      put(cx,cy+.22,z+.49,.63,.59,.48,face);
      put(cx-.13,cy+.38,z+.76,.28,.29,.13,"#fff9ed");
    }
  }
}
export function wristTieMesh(color,x,y,width,depth,put){
  const path=Array.from({length:11},(_,i)=>{
    const a=i*Math.PI/5;
    return [x+Math.cos(a)*width*.54,y+Math.sin(a*3)*.11,.25+Math.sin(a)*depth*.54];
  });
  linkedLine(put,path,color,.72,.65,mixColor(color,"#fff2e8",.40));
}

// Determine the crown from existing geometry so caps and clips follow both
// the short cuts and the taller crowns without referencing the ponytail tip.
export function headFitAt(parts,head){
  let crown=head+5.93,temple=6.88;
  const offer=(x,y,z)=>{
    if(Math.abs(x)<5.15&&z>=-2.70&&y<=head+9.15)crown=Math.max(crown,y);
    if(y>=head-1.40&&y<=head+3.3&&z>=-2.7&&z<=2.95)temple=Math.max(temple,Math.abs(x));
  };
  for(const p of parts){
    if(p.points){for(const q of p.points)offer(...q);}
    else if(p.rim){for(const [x,v] of p.rim)offer(x,v,p.z);}
    else if(Number.isFinite(p.x)){
      offer(p.x,p.y+p.h/2,p.z);
      offer(Math.abs(p.x)+p.w/2,p.y,p.z);
    }
  }
  return {crown,temple:Math.min(8.74,temple)};
}

function capShape(head,{crown,temple}){
  const base=head+3.87,top=head+6.74+Math.min(1.20,(crown-head-5.93)*.54);
  const width=Math.min(7.84,temple*.56+3.46);
  return {base,top,center:-.38,rows:[
    [top,width*.58,4.16,4.95],[top-.70,width*.89,5.58,6.64],
    [base+(top-base)*.41,width*.99,6.02,7.19],[base+.19,width,6.24,7.38],[base-.12,width*.98,6.06,7.26],
  ]};
}

// Tuck only the crown under the cap; bangs, locks, and ponytails stay visible.
export function hairUnderCap(head,fit){
  const {base,top,center,rows}=capShape(head,fit);
  return (x,y,z)=>{
    if(y<=base-.84||(z<=-6.5&&y<=base+.33)||Math.abs(x)>5.87&&y<=base+.04&&z<4.40)return [x,y,z];
    const fittedY=Math.min(y,top-.19);
    const index=rows.findIndex(([v])=>v<=fittedY);
    const row=index<0?rows.length-1:Math.max(1,index);
    const low=rows[row],high=rows[row-1];
    const t=Math.max(0,Math.min(1,(fittedY-low[0])/(high[0]-low[0])));
    const depth=z>center?3:2;
    const rx=(low[1]+(high[1]-low[1])*t)*.903,rz=(low[depth]+(high[depth]-low[depth])*t)*.889;
    const tight=Math.max(1,Math.hypot(x/rx,(z-center)/rz));
    const blend=Math.min(1,(y-base+.71)/1.01);
    const k=1-(1-1/tight)*blend;
    return [x*k,fittedY,center+(z-center)*k];
  };
}

function fittedCap(head,fit,color,mesh,put){
  const dark=mixColor(color,"#1b1827",.48),trim=mixColor(color,"#f5f0ec",.29);
  const {base,top,center,rows}=capShape(head,fit);
  // The rounded-rectangle crown wraps across the flat pixel forehead
  // instead of letting the corners of the face poke through an ellipse.
  const n=16,points=[],faces=[],squared=(v)=>Math.sign(v)*Math.abs(v)**.56;
  rows.forEach(([y,rx,back,forward],r)=>{
    for(let j=0;j<n;j++){
      const a=(j+.5)*(2*Math.PI/n);
      const z=Math.sin(a),front=Math.max(0,z);
      points.push([squared(Math.cos(a))*rx,y+(r>=3?.13*front:0),center+squared(z)*(z>0?forward:back)]);
    }
  });
  faces.push({ids:Array.from({length:n},(_,i)=>i),color,light:1.10});
  for(let r=0;r<rows.length-1;r++)for(let j=0;j<n;j++){
    const a=r*n+j,b=r*n+(j+1)%n;
    faces.push({ids:[a,a+n,b+n,b],color:r===3?dark:color,light:j%3===1?.88:1.04,shine:r<2&&j%3===0?9:0});
  }
  mesh(points,faces);
  const edgeY=base+.04;
  const rim=[[-6.03,edgeY,3.64],[6.03,edgeY,3.64],[5.89,edgeY-.08,7.17],
    [4.26,edgeY-.23,8.36],[2.55,edgeY-.28,8.92],[-2.55,edgeY-.28,8.92],
    [-4.26,edgeY-.23,8.36],[-5.89,edgeY-.08,7.17]];
  const brimFaces=[{ids:rim.map((_,i)=>i),color,light:1.09,shine:7}];
  for(let j=1;j<rim.length;j++){
    const k=(j+1)%rim.length;
    brimFaces.push({ids:[j,j+rim.length,k+rim.length,k],color:j>=2&&j<=5?trim:dark,light:.87});
  }
  mesh([...rim,...rim.map(([x,y,z])=>[x,y-.40,z])],brimFaces);
  const seam=rows.slice(0,4).map(([y,,,rz],i)=>[0,y+(i===3?.12:0),center+rz*squared(Math.cos(Math.PI/n))+.07]);
  linkedLine(put,seam,mixColor(color,trim,.49),.25);
  put(0,top+.045,-.84,.88,.35,.73,dark);
}

function overEarBand({head,crown,radius,y0,z,depth,weight},color,mesh){
  const light=mixColor(color,"#f2e9e9",.30),dark=mixColor(color,"#131522",.48);
  const rise=Math.max(2.8,crown+.35-(head+y0));
  const points=[],faces=[],count=14;
  for(let i=0;i<=count;i++){
    const a=i*Math.PI/count,c=Math.cos(a),s=Math.sin(a);
    const ox=c*(radius+weight*.38),oy=head+y0+s*(rise+weight*.47);
    const ix=c*(radius-weight*.56),iy=head+y0+s*(rise-weight*.48);
    points.push([ox,oy,z+depth*.5],[ix,iy,z+depth*.5],[ox,oy,z-depth*.5],[ix,iy,z-depth*.5]);
  }
  for(let i=0;i<count;i++){
    const k=i*4,j=k+4;
    faces.push({ids:[k,k+1,j+1,j],color:i%3?light:color,light:1});
    faces.push({ids:[k+2,j+2,j+3,k+3],color:dark,light:.92});
    faces.push({ids:[k,j,j+2,k+2],color,light:1.01});
    faces.push({ids:[k+1,k+3,j+3,j+1],color:dark,light:.83});
  }
  mesh(points,faces);
}

function earCup(mesh,side,x,y,z,ry,rz,depth,color){
  const pts=[],faces=[],n=10;
  for(let r=0;r<3;r++)for(let i=0;i<n;i++){
    const a=(i+.5)*2*Math.PI/n;
    const taper=[.91,1,.79][r];
    pts.push([side*(x+(r-1)*depth*.5),y+Math.cos(a)*ry*taper,z+Math.sin(a)*rz*taper]);
  }
  const winding=(ids)=>side>0?ids.toReversed():ids;
  faces.push({ids:winding(Array.from({length:n},(_,i)=>2*n+i)),color,light:1.08});
  for(let r=0;r<2;r++)for(let i=0;i<n;i++){
    const a=r*n+i,b=r*n+(i+1)%n;
    faces.push({ids:winding([a,b,b+n,a+n]),color,light:i%3===1?.76:.96});
  }
  mesh(pts,faces);
}

const santaShapePower=.62;
function santaHatFit(head,{temple}){
  return {base:head+3.76,span:Math.min(8.05,6.6+Math.max(0,temple-6.5)*.54),centerZ:-.27,depth:6.78};
}

// The Santa brim sits lower than the cap crown. Tuck the upper hair inside
// its white band, leaving any strands below that band at their actual length.
export function hairUnderSantaHat(head,fit){
  const {base,span,centerZ,depth}=santaHatFit(head,fit);
  const power=2/santaShapePower;
  const norm=(x,z)=>Math.pow(Math.pow(Math.abs(x)/(span*.86),power)+Math.pow(Math.abs(z-centerZ)/(depth*.85),power),1/power);
  return (x,y,z)=>{
    const height=y-base;
    if(height<=-1.38||height<-.45&&Math.abs(x)>5.64&&z<4.35)return [x,y,z];
    const t=Math.min(1,(height+1.38)/1.44),blend=t*t*(3-2*t);
    const k=1-blend*(1-1/Math.max(1,norm(x,z)));
    const capped=height>.28?base+.28+1.07*(1-Math.exp(-(.94/1.07)*(height-.28))):y;
    return [x*k,capped,centerZ+(z-centerZ)*k];
  };
}

function christmasHat(head,fit,color,mesh,put){
  const {base,span,centerZ,depth}=santaHatFit(head,fit);
  const fur="#fff0de",furShade="#d5c3bb",furLight="#fffbef";
  const bright=mixColor(color,"#fff0dd",.26),dark=mixColor(color,"#281d31",.42);
  const ring=(rows,paint)=>{
    const n=16,points=[],faces=[],soft=v=>Math.sign(v)*Math.abs(v)**santaShapePower;
    rows.forEach(([y,dx,rx,rz,dz],r)=>{
      for(let i=0;i<n;i++){
        const a=(i+.5)*Math.PI*2/n;
        const fluff=r===rows.length-1&&paint==="fur"?(i%2?.12:-.12):0;
        points.push([dx+soft(Math.cos(a))*rx,y+fluff,centerZ+dz+soft(Math.sin(a))*rz]);
      }
    });
    faces.push({ids:Array.from({length:n},(_,i)=>i),color:paint==="fur"?furLight:bright,light:1.03});
    for(let r=0;r<rows.length-1;r++)for(let i=0;i<n;i++){
      const a=r*n+i,b=r*n+(i+1)%n;
      const tone=paint==="fur"?(r===2?furShade:i%4===0?furLight:fur):
        (i%7===2?bright:i%5===1?dark:color);
      faces.push({ids:[a,a+n,b+n,b],color:tone,light:i<8?1.06:.85});
    }
    mesh(points,faces);
  };
  // A soft cone bends sideways, then drops onto the pompon. The brim wraps
  // around the ears in three dimensions instead of being a printed decal.
  ring([
    [base+8.1,4.30,1.15,1.42,.03],[base+7.6,5.20,1.70,1.99,.08],
    [base+6.7,4.66,2.37,2.73,.02],[base+5.7,3.29,3.17,3.51,-.10],
    [base+4.2,1.72,4.62,4.66,-.14],[base+2.63,.65,span*.82,5.51,-.10],
    [base+1.13,0,span*.97,6.41,0],
  ],"velvet");
  put(6.68,base+6.28,.03,2.35,1.23,2.12,dark);
  put(7.17,base+5.94,.08,1.39,.91,1.42,color);
  ring([[base+2.02,0,span*.97,6.18,0],[base+1.45,0,span*1.03,6.62,0],
    [base+.45,0,span*1.02,depth,0],[base-.12,0,span*.95,6.47,0]],"fur");
  // Layer the pompon and scatter tiny highlights along the front edge.
  put(7.72,base+5.00,.26,3.20,2.33,2.79,fur);
  put(7.70,base+5.55,.34,2.19,1.57,2.07,furLight);
  put(7.88,base+4.26,.22,2.21,1.06,1.92,furShade);
  put(6.93,base+5.18,1.28,.71,1.33,.72,furLight);
  for(let i=-5;i<=5;i++){
    const x=i*.87,z=centerZ+6.66*Math.sqrt(1-(x/span)**2);
    put(x,base+.56+(i&1)*.35,z,.51,.52,.43,i%3===0?furShade:furLight);
  }
  put(-4.31,base+1.20,5.85,1.11,.36,.48,"#2b6b4b");
  put(-3.69,base+1.40,6.07,.34,.49,.34,"#cd3b50");
}

export function headwearMesh(style,color,{head,fit,put,plate,mesh,tiePoints=[]}){
  const {crown,temple}=fit;
  const light=mixColor(color,"#fff3e3",.37),dark=mixColor(color,"#25202d",.42);
  if(style===1)fittedCap(head,fit,color,mesh,put);
  if(style===2){
    const y=crown-.65,x=4.22,z=4.56;
    plate([[x-.42,y],[x-2.02,y+.98],[x-2.22,y-.60],[x-.39,y-.36]],z,.76,color);
    plate([[x+.35,y],[x+1.80,y+1.08],[x+2.13,y-.48],[x+.37,y-.36]],z,.76,light);
    put(x,y,z+.12,.71,.71,.65,dark);
    linkedLine(put,[[x-.50,y-.22,z],[x-1.14,y-1.70,z],[x-1.41,y-1.89,z]],color,.40);
    linkedLine(put,[[x+.36,y-.17,z],[x+1.18,y-1.63,z]],light,.40);
  }
  if(style===3){
    const y=crown-2.31;
    put(5.45,y,3.94,3.44,.52,.71,dark);
    for(let i=0;i<5;i++)put(4.08+i*.63,y+(i%2)*.22,4.25,.44,.85,.36,i%2?color:light);
  }
  if(style===4)overEarBand({head,crown,radius:temple-.09,y0:1.34,z:2.21,depth:1.04,weight:.60},color,mesh);
  if(style===5){
    const radius=temple+.26,pad=mixColor(color,"#151623",.77);
    overEarBand({head,crown,radius,y0:2.22,z:.69,depth:2.40,weight:1.22},color,mesh);
    for(const s of [-1,1]){
      put(s*radius,head+2.34,.66,.88,2.10,1.25,dark);
      put(s*(radius+.39),head+1.76,.71,1.20,1.36,1.74,color);
      earCup(mesh,s,radius-.10,head-.21,.70,2.75,2.44,1.48,pad);
      earCup(mesh,s,radius+.72,head-.19,.72,2.51,2.17,1.38,color);
      earCup(mesh,s,radius+1.36,head-.21,.73,1.68,1.55,.46,dark);
      earCup(mesh,s,radius+1.55,head-.20,.75,1.12,1.04,.23,mixColor(color,dark,.29));
      put(s*(radius+1.68),head+.38,1.28,.22,.54,.67,light);
      put(s*(radius+1.44),head-1.66,1.23,.29,.34,.54,light);
    }
  }
  if(style===6)for(const [x,dy,z] of tiePoints){
    const pts=Array.from({length:13},(_,i)=>{
      const a=i*Math.PI/6;
      return [x+1.54*Math.cos(a),head+dy+.19*Math.sin(a*3),z+1.45*Math.sin(a)];
    });
    linkedLine(put,pts,color,.78,.55,light);
  }
  if(style>=7&&style<=9)animalEarMesh(style,color,{head,crown,temple,put,plate,mesh,band:overEarBand});
  if(style===santaHatStyle)christmasHat(head,fit,color,mesh,put);
}
