import { memo, useEffect, useMemo, useRef, useState } from "react";
import { makeKnight, projectKnight } from "./knightModel.mjs";
import { fixedFloorOffset,pixelHeight,pixelWidth,rasterKnight,roomFloorOffset,roomKnightTilt } from "./knightPixels.mjs";
import { referenceHairStart } from "./womensHair.mjs";
import { strideFrames } from "./islandMotion.mjs";
import { danceMotion } from "./islandDances.mjs";
import { fashionItem } from "./fashionCatalog.mjs";
import { holidayLook } from "./holidayWardrobe.mjs";

const crops={head:[25,2,46,51],shirt:[25,35,46,50],pants:[26,55,44,55]};
const zoomed=new Set(["ear","neck","bag","wrist","wristLeft","hat","feet"]);
export default memo(function KnightAvatar({look,yaw=0,walking=false,seated=false,talking=false,preview=false,detail,centerPreview=false,thumbnail=false,
  crouch=0,running=false,airborne=false,stepFrame,waving=false,grounded=false,fixedFloor=false,emote=null,held=null,ticket=null,clear=false}){
  const canvas=useRef(null);
  const [frame,setFrame]=useState(0);
  const [sparkAt,setSparkAt]=useState(0),sparking=held?.kind==="sparkler";
  const driven=stepFrame!==undefined;
  useEffect(()=>{
    if(((!walking||seated||driven)&&!talking&&!waving)||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const timer=setInterval(()=>setFrame((v)=>(v+1)%strideFrames),waving?70:walking?43:120);
    return ()=>clearInterval(timer);
  },[walking,seated,talking,driven,waving]);
  useEffect(()=>{
    if(!sparking||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const started=performance.now(),timer=setInterval(()=>{if(!document.hidden)setSparkAt((performance.now()-started)/1000);},91);
    return ()=>clearInterval(timer);
  },[sparking]);
  const wave=waving?frame*Math.PI/4:null;
  const model=useMemo(()=>makeKnight(look,{walking,frame:stepFrame??frame,crouch,running,airborne,wave,emote,held,ticket,
    talking:(emote?.id==="laugh"||emote?.id==="floorlaugh")?Math.floor(emote.elapsed/88)%3!==1:
      talking&&Math.floor(frame/(waving?2:walking?3:1))%2===1}),[look,walking,frame,stepFrame,crouch,running,airborne,talking,wave,waving,emote,held,ticket]);
  // Duets keep their shared hand-alignment projection.
  // Turning the camera cannot re-anchor a seated avatar to a different toe.
  const tilt=grounded&&!fixedFloor?roomKnightTilt:.20;
  const facing=yaw+(danceMotion(emote)?.yaw??0);
  const geometry=useMemo(()=>projectKnight(model,facing,tilt,false),[model,facing,tilt]);
  const faceY=24-Math.round(((look?.h??100)-100)*.72);
  const faceCrop=useMemo(()=>[31,faceY,34,26],[faceY]);
  const wideHair=look?.body===2&&look?.hs>=referenceHairStart;
  const hairCrop=useMemo(()=>wideHair?[20,Math.max(0,faceY-20),56,65]:[24,Math.max(0,faceY-20),48,57],[faceY,wideHair]);
  const beardCrop=useMemo(()=>[25,Math.max(0,faceY-7),46,48],[faceY]);
  const shift=Math.round(((look?.h??100)-100)*.65);
  const footwear=holidayLook(look?.body,look?.holiday)?.garments.fx.shape??fashionItem("fx",look?.cf,look?.body)?.shape;
  const crop=useMemo(()=>{
    if(detail==="face")return faceCrop;
    if(detail==="hair")return hairCrop;
    if(detail==="beard")return beardCrop;
    if(detail==="ear")return [27,Math.max(0,faceY-2),42,33];
    if(detail==="neck")return [26,Math.max(1,39-shift),44,35];
    if(detail==="bag")return [23,35-shift,50,62];
    if(detail==="wrist")return [16,58-shift,34,31];
    if(detail==="wristLeft")return [46,58-shift,34,31];
    if(detail==="hat")return [19,Math.max(0,faceY-20),58,47];
    if(detail==="feet"){
      const top=footwear==="knee"?78-Math.max(0,shift):["winter","platform","bootplatform","combat","western","chelsea","ankle","skate","gladiator"].includes(footwear)?86:96;
      return [22,top,52,pixelHeight-top];
    }
    return crops[detail];
  },[detail,faceCrop,hairCrop,beardCrop,faceY,shift,footwear]);
  const density=clear||preview&&!thumbnail&&zoomed.has(detail)?2:1;
  useEffect(()=>{
    const ctx=canvas.current?.getContext("2d");
    if(!ctx)return;
    const pixels=rasterKnight(geometry,density,{revealHeld:grounded&&Boolean(held||ticket),sparkAt:sparking?sparkAt:null,sparkBurst:emote?.id==="sparkWave"?1:0});
    if(!crop){
      const w=pixelWidth*density,h=pixelHeight*density,dy=grounded?(fixedFloor?fixedFloorOffset:roomFloorOffset)*density:0;
      if(grounded)ctx.clearRect(0,0,w,h);
      ctx.putImageData(new ImageData(pixels,w,h),0,dy);return;
    }
    const [x,y,w,h]=crop.map(v=>v*density),out=new ImageData(w,h);
    for(let row=0;row<h;row++){
      const from=((y+row)*pixelWidth*density+x)*4;
      out.data.set(pixels.subarray(from,from+w*4),row*w*4);
    }
    ctx.putImageData(out,0,0);
  },[geometry,crop,density,grounded,fixedFloor,held,ticket,sparking,sparkAt,emote?.id]);
  return <canvas ref={canvas} width={(crop?.[2]??pixelWidth)*density} height={(crop?.[3]??pixelHeight)*density} aria-hidden="true"
    style={{height:"100%",width:"100%",objectFit:preview||grounded?"contain":"fill",objectPosition:centerPreview?"center":"center bottom",imageRendering:clear?"auto":"pixelated"}}/>;
});
