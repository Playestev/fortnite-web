import { makeKnight,projectKnight } from "./knightModel.mjs";
import { knightBaseline,knightPixelScale,pixelHeight,pixelWidth,rasterKnight } from "./knightPixels.mjs";
import { wardrobeForRender } from "./wardrobe.mjs";

export const PHOTO_WIDTH=960,PHOTO_HEIGHT=760;
export const photoPoses=Object.freeze([
  {id:"normal",es:"Normal",en:"Normal"}, {id:"tongue",es:"Sacar la lengua",en:"Stick out tongue"},
  {id:"hands",es:"Manos arriba",en:"Hands up"}, {id:"cheek",es:"Beso en la mejilla (2)",en:"Cheek kiss (2)",count:2},
  {id:"wave",es:"Saludar",en:"Wave"}, {id:"heart",es:"Corazón con las manos",en:"Hand heart"},
  {id:"star",es:"Pose de estrella",en:"Star pose"},
  {id:"highfive",es:"Chocar las manos (2)",en:"High five (2)",count:2},
  {id:"doubleheart",es:"Corazón entre dos (2)",en:"Two-person heart (2)",count:2},
  {id:"trioBand",es:"Trío de portada (3)",en:"Album-cover trio (3)",count:3},
  {id:"trioCheers",es:"Celebración en equipo (3)",en:"Team celebration (3)",count:3},
]);
export const photoPoseAvailable=(pose,count)=>photoPoses.some(p=>p.id===pose&&(!p.count||p.count===count));
const photoModes={hands:"photoHands",tongue:"photoTongue",cheek:"kiss",wave:"photoWave",heart:"photoHeart",
  star:"photoStar",highfive:"photoHighFive",doubleheart:"photoHeart",trioBand:"photoTogether",trioCheers:"photoCheers"};
export const filters=Object.freeze([
  {id:"natural",es:"Natural",en:"Natural"}, {id:"gold",es:"Luz cálida",en:"Warm light"},
  {id:"snow",es:"Nieve",en:"Snow"}, {id:"mono",es:"Blanco y negro",en:"Black and white"},
  {id:"vintage",es:"Vintage",en:"Vintage"}, {id:"berry",es:"Frambuesa",en:"Berry"},
]);

export function portraitHead(look){
  const a=wardrobeForRender(look),tilt=.045,shift=42*(a.h-100)/100;
  const faces=projectKnight(makeKnight(a),0,tilt,false).map(p=>({...p,vertices:p.vertices.map(([x,y,z])=>[x,y+shift,z])}));
  const width=pixelWidth*2,height=pixelHeight*2,rgba=rasterKnight(faces,2);
  // Crop at the base of the neck; no outfit or name gets into the photo.
  const bottom=Math.round(2*(knightBaseline+(25-38.85)*knightPixelScale));
  let top=bottom,left=width,right=0;
  for(let y=0;y<bottom;y++)for(let x=0;x<width;x++)if(rgba[(y*width+x)*4+3]){
    top=Math.min(top,y);left=Math.min(left,x);right=Math.max(right,x);
  }
  return {width,height,rgba,clip:[left,top,Math.max(1,right-left+1),Math.max(1,bottom-top)]};
}
export function portraitAvatar(look,pose="normal",turn=0,{side=1,role=0,group=false}={}){
  const a=wardrobeForRender(look),mode=photoModes[pose];
  const emote=mode?{id:mode,progress:mode==="kiss"?.33:.47,elapsed:617,side,role,group}:null;
  const faces=projectKnight(makeKnight(a,{emote}),turn,.07,false),vs=faces.flatMap(face=>face.vertices);
  const low=Math.min(...vs.map(v=>v[1])),high=Math.max(...vs.map(v=>v[1]));
  const delta=(pixelHeight/2-knightBaseline)/knightPixelScale-(low+high)*.5;
  const spread=Math.min(1,(pixelHeight-7)/(knightPixelScale*(high-low)));
  const geometry=faces.map(f=>({...f,vertices:f.vertices.map(([x,y,z])=>[x*spread,(y+delta-(pixelHeight/2-knightBaseline)/knightPixelScale)*spread+(pixelHeight/2-knightBaseline)/knightPixelScale,z])}));
  const width=pixelWidth*2,height=pixelHeight*2,rgba=rasterKnight(geometry,2);
  let x0=width,y0=height,x1=0,y1=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(rgba[(y*width+x)*4+3]){
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
  }
  return {width,height,rgba,clip:[x0,y0,Math.max(1,x1-x0+1),Math.max(1,y1-y0+1)]};
}

function pathRound(ctx,x,y,w,h,r){
  ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function snow(ctx,x,y,r,color){
  ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,r*.105);
  for(let i=0;i<6;i++){
    const t=i*Math.PI/3,dx=Math.cos(t),dy=Math.sin(t);
    ctx.moveTo(x,y);ctx.lineTo(x+dx*r,y+dy*r);
    for(const s of [-1,1]){
      ctx.moveTo(x+dx*r*.72,y+dy*r*.72);ctx.lineTo(x+(dx*.51-dy*s*.23)*r,y+(dy*.51+dx*s*.23)*r);
    }
  }
  ctx.stroke();
}
function spark(ctx,x,y,r,c){
  ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r*.25,y-r*.25);ctx.lineTo(x+r,y);
  ctx.lineTo(x+r*.25,y+r*.25);ctx.lineTo(x,y+r);ctx.lineTo(x-r*.25,y+r*.25);ctx.lineTo(x-r,y);ctx.lineTo(x-r*.25,y-r*.25);ctx.closePath();ctx.fill();
}
function festiveBough(ctx,x,y,flip){
  for(let k=0;k<14;k++){
    const t=k/13,start=x+flip*t*151,dy=Math.sin(t*Math.PI)*19;
    for(const s of [-1,1])for(let j=0;j<6;j++){
      const dx=flip*(10+j*2.5),a=y+dy+s*j*1.9;
      ctx.beginPath();ctx.strokeStyle=["#526d42","#385337","#728453"][j%3];ctx.lineWidth=2;
      ctx.moveTo(start,a);ctx.lineTo(start+dx,y+dy+s*(12+j*2.8));ctx.stroke();
    }
    if(k%3===1){ctx.beginPath();ctx.fillStyle=k%2?"#b83e4d":"#d4a257";ctx.arc(start,y+dy+3,k%2?5:4,0,Math.PI*2);ctx.fill();}
  }
}
function colourGrade(ctx,x,y,w,h,id){
  if(id==="natural")return;
  const frame=ctx.getImageData(x,y,w,h),a=frame.data;
  for(let i=0;i<a.length;i+=4){
    const r=a[i],g=a[i+1],b=a[i+2],l=r*.24+g*.66+b*.10;
    if(id==="mono"){a[i]=a[i+1]=a[i+2]=l*1.10+7;}
    else if(id==="gold"){a[i]=r*1.13+14;a[i+1]=g*1.03+7;a[i+2]=b*.87+5;}
    else if(id==="snow"){a[i]=r*.88+15;a[i+1]=g*1.03+13;a[i+2]=b*1.14+19;}
    else if(id==="vintage"){a[i]=r*.28+l*.76+15;a[i+1]=g*.23+l*.78+7;a[i+2]=b*.31+l*.58+5;}
    else if(id==="berry"){a[i]=r*1.11+10;a[i+1]=g*.86+6;a[i+2]=b*1.12+14;}
  }
  ctx.putImageData(frame,x,y);
}

export function drawFiestaPhoto(canvas,looks,{filter="natural",frame=true,language="es"}={}){
  const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)return;
  canvas.width=PHOTO_WIDTH;canvas.height=PHOTO_HEIGHT;
  const w=canvas.width,h=canvas.height,x=frame?66:0,y=frame?119:0,pw=w-x*2,ph=frame?506:h-84;
  const ink=ctx.createLinearGradient(0,0,w,h);ink.addColorStop(0,"#142f28");ink.addColorStop(.55,"#295743");ink.addColorStop(1,"#152a27");
  ctx.fillStyle=ink;ctx.fillRect(0,0,w,h);
  ctx.save();pathRound(ctx,x,y,pw,ph,frame?27:0);ctx.clip();
  const sky=ctx.createRadialGradient(w*.49,y+ph*.54,18,w*.49,y+ph*.54,ph*.88);
  sky.addColorStop(0,"#886046");sky.addColorStop(.65,"#354b42");sky.addColorStop(1,"#1d3230");
  ctx.fillStyle=sky;ctx.fillRect(x,y,pw,ph);
  for(let i=0;i<100;i++){
    const px=x+((i*347+85)%pw),py=y+((i*183+29)%ph),r=i%9===0?6.2:1.0+(i%5)*.49;
    if(i%9===0)spark(ctx,px,py,r,"#ffdda7b9");else{ctx.beginPath();ctx.fillStyle=i%3?"#ffc67b6d":"#fff0d77a";ctx.arc(px,py,r,0,Math.PI*2);ctx.fill();}
  }
  const visible=looks.slice(0,3).map(v=>v?.look?{look:v.look,pose:v.pose,nickname:v.nickname}: {look:v,pose:"normal"}),count=visible.length;
  const group=visible.find(p=>photoPoses.some(m=>m.id===p.pose&&m.count===count))?.pose;
  const kiss=group==="cheek"?visible.findIndex(p=>p.pose==="cheek"):-1;
  const duo=count===2&&Boolean(group),nearHands=group==="highfive"||group==="doubleheart";
  const banner=language==="en"?"CHRISTMAS POSADA 2026":"POSADA NAVIDEÑA 2026";
  visible.forEach(({look,pose},i)=>{
    const side=i===0?-1:1,yaw=duo?side*(kiss>=0?.44:.14):group==="trioBand"?(i-1)*.28:0;
    const shape=group==="cheek"?(kiss===i?"cheek":"normal"):group??(photoPoseAvailable(pose,count)?pose:"normal");
    const body=portraitAvatar(look,shape,yaw,{side:-side,role:i,group:Boolean(group)}),layer=canvas.ownerDocument.createElement("canvas");layer.width=body.width;layer.height=body.height;
    const tip=layer.getContext("2d"),pixels=tip.createImageData(body.width,body.height);pixels.data.set(body.rgba);tip.putImageData(pixels,0,0);
    const [hx,hy,hw,hh]=body.clip,cell=count===3?.28:count===2?.41:.58;
    const fit=Math.min(pw*cell/hw,ph*(group==="trioCheers"?.76:.85)/hh),a=hw*fit,b=hh*fit;
    const center=count===1?w*.5:count===3?w*.5+(i-1)*pw*.29:w*.5+side*pw*(kiss>=0?.115:nearHands?.155:.218);
    const rise=group==="trioCheers"?(i===1?ph*.125:ph*.075):group==="trioBand"&&i===1?ph*.05:0;
    ctx.imageSmoothingEnabled=false;ctx.save();
    if(kiss>=0){ctx.translate(center,y+ph*.69);ctx.rotate(-side*.115);ctx.translate(-center,-(y+ph*.69));}
    ctx.drawImage(layer,hx,hy,hw,hh,Math.round(center-a*.5),Math.round(y+ph*.91-b-rise),Math.round(a),Math.round(b));
    ctx.restore();
  });
  if(kiss>=0||group==="doubleheart"){
    ctx.fillStyle="#fa7c93";ctx.beginPath();ctx.moveTo(w/2,y+60);
    ctx.bezierCurveTo(w/2-37,y+44,w/2-17,y+11,w/2,y+34);
    ctx.bezierCurveTo(w/2+18,y+11,w/2+37,y+44,w/2,y+60);ctx.fill();
  }
  if(group==="highfive")for(const [dx,dy,r] of [[0,96,14],[-35,78,10],[32,80,8]])spark(ctx,w/2+dx,y+dy,r,"#ffe1aa");
  if(group==="trioCheers")for(let i=0;i<15;i++)spark(ctx,w/2+(i-7)*36,y+44+(i%4)*17,i%3+4,["#ffecb0","#f9a1a7","#afe6c9"][i%3]);
  ctx.restore();
  colourGrade(ctx,x,y,pw,ph,filter);
  const namesY=frame?y+ph-46:h-84;
  namePlates(ctx,visible,w,pw,namesY);
  if(!frame){
    ctx.fillStyle="#fbdda8";ctx.textAlign="center";ctx.font="700 30px Georgia, serif";ctx.fillText(banner,w*.5,h-17);
    return;
  }
  ctx.strokeStyle="#dba659";ctx.lineWidth=6;pathRound(ctx,29,29,w-58,h-58,30);ctx.stroke();
  ctx.strokeStyle="#f4d69b";ctx.lineWidth=1.75;pathRound(ctx,40,40,w-80,h-80,25);ctx.stroke();
  ctx.strokeStyle="#d6a659";ctx.lineWidth=4;pathRound(ctx,x,y,pw,ph,26);ctx.stroke();
  festiveBough(ctx,57,90,1);festiveBough(ctx,w-57,90,-1);festiveBough(ctx,66,h-86,1);festiveBough(ctx,w-66,h-86,-1);
  for(const [xx,yy,s] of [[99,66,14],[224,86,10],[737,71,8],[858,72,14],[100,687,16],[854,690,16],[236,681,9],[735,689,9]])snow(ctx,xx,yy,s,"#edd8a4");
  ctx.fillStyle="#f9e1ad";ctx.textAlign="center";ctx.font="800 43px Georgia, serif";ctx.fillText("GANKER GAMES",w*.5,91);
  ctx.font="700 25px Georgia, serif";ctx.fillText(banner,w*.5,682);
  ctx.font="600 14px sans-serif";ctx.fillStyle="#d5b778";ctx.fillText("G A N K E R  I S L A N D",w*.5,705);
}

function namePlates(ctx,people,w,pw,y){
  const cols=people.length;
  people.forEach(({nickname},i)=>{
    if(typeof nickname!=="string")return;
    const name=nickname.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,"").trim();
    if(!name)return;
    const step=cols===3?.29:.43,x=w/2+(i-(cols-1)/2)*pw*step,limit=pw*(cols===3?.263:.36);
    ctx.font=`700 ${cols===3?21:25}px system-ui, sans-serif`;
    let shortened=name;
    const unit=Array.from(name);
    while(unit.length>1&&ctx.measureText(shortened).width>limit-23){unit.pop();shortened=unit.join("")+"…";}
    const width=Math.min(limit,ctx.measureText(shortened).width+25);
    ctx.fillStyle="#102420f2";ctx.strokeStyle="#deb877";ctx.lineWidth=1.7;
    pathRound(ctx,x-width/2,y,width,36,12);ctx.fill();ctx.stroke();
    ctx.fillStyle="#fff3d2";ctx.textAlign="center";ctx.fillText(shortened,x,y+25,limit-14);
  });
}
