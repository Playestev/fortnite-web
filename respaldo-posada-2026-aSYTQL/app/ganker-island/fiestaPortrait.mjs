import { makeKnight,projectKnight } from "./knightModel.mjs";
import { knightBaseline,knightPixelScale,pixelHeight,pixelWidth,rasterKnight } from "./knightPixels.mjs";
import { wardrobeForRender } from "./wardrobe.mjs";

export const PHOTO_WIDTH=960,PHOTO_HEIGHT=760;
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

export function drawFiestaPhoto(canvas,looks,{filter="natural",frame=true}={}){
  const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)return;
  canvas.width=PHOTO_WIDTH;canvas.height=PHOTO_HEIGHT;
  const w=canvas.width,h=canvas.height,x=frame?66:0,y=frame?119:0,pw=w-x*2,ph=frame?506:h;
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
  const visible=looks.slice(0,2),count=visible.length;
  visible.forEach((look,i)=>{
    const head=portraitHead(look),layer=canvas.ownerDocument.createElement("canvas");layer.width=head.width;layer.height=head.height;
    const tip=layer.getContext("2d"),pixels=tip.createImageData(head.width,head.height);pixels.data.set(head.rgba);tip.putImageData(pixels,0,0);
    const [hx,hy,hw,hh]=head.clip,fit=Math.min((count===1?pw*.62:pw*.433)/hw,ph*.76/hh);
    const a=hw*fit,b=hh*fit,center=count===1?w*.5:w*.5+(i===0?-1:1)*pw*.241;
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(layer,hx,hy,hw,hh,Math.round(center-a*.5),Math.round(y+ph*.51-b*.50),Math.round(a),Math.round(b));
  });
  ctx.restore();
  colourGrade(ctx,x,y,pw,ph,filter);
  if(!frame)return;
  ctx.strokeStyle="#dba659";ctx.lineWidth=6;pathRound(ctx,29,29,w-58,h-58,30);ctx.stroke();
  ctx.strokeStyle="#f4d69b";ctx.lineWidth=1.75;pathRound(ctx,40,40,w-80,h-80,25);ctx.stroke();
  ctx.strokeStyle="#d6a659";ctx.lineWidth=4;pathRound(ctx,x,y,pw,ph,26);ctx.stroke();
  festiveBough(ctx,57,90,1);festiveBough(ctx,w-57,90,-1);festiveBough(ctx,66,h-86,1);festiveBough(ctx,w-66,h-86,-1);
  for(const [xx,yy,s] of [[99,66,14],[224,86,10],[737,71,8],[858,72,14],[100,687,16],[854,690,16],[236,681,9],[735,689,9]])snow(ctx,xx,yy,s,"#edd8a4");
  ctx.fillStyle="#f9e1ad";ctx.textAlign="center";ctx.font="800 43px Georgia, serif";ctx.fillText("GANKER GAMES",w*.5,91);
  ctx.font="700 25px Georgia, serif";ctx.fillText("POSADA NAVIDEÑA",w*.5,682);
  ctx.font="600 14px sans-serif";ctx.fillStyle="#d5b778";ctx.fillText("G A N K E R  I S L A N D",w*.5,705);
}
