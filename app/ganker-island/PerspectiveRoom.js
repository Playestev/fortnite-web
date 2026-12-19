import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { defaultWardrobe as playestevLook } from "./wardrobe.mjs";
import KnightAvatar from "./KnightAvatar";
import IslandSettings from "./IslandSettings";
import IslandTouchHUD from "./IslandTouchHUD";
import RoomSpeech from "./RoomSpeech";
import FirstPersonHands from "./FirstPersonHands";
import { DuetBanner,EmoteWheel,PlayerCard } from "./IslandSocial";
import { CABIN_TREE, CAMERA_PLANE, cameraAngle, clampPitch, duetCamera, followCamera, horizonAt, localAvatarProjection, project, slidePosition, thirdPersonFrame, walkVector, wallHit } from "./perspective.mjs";
import { applySceneDepth,byActorDepth } from "./sceneDepth.mjs";
import { CABIN_ROOF, cabinRug, featureColor, floorIndex, gableDistance, gableEndColor, gableHeight, gableProjection, gableRoofColor, holidayBulb, holidayWire, logIndex, northWallFeature, sideWallFeature, sampleFloor, sampleLog } from "./cabin.mjs";
import { STAGE,STAIR_LANDING,THEATER_TOP,cabinExit,inDeck,nearDeckFaces,onPerformanceDeck,roomDoor,stageBackWall,stageHeight,stageViewHeight,theaterCeiling,theaterDeckFace,theaterDeckTop,theaterFloor,theaterWall } from "./stage.mjs";
import { stageGeometry,stageMic } from "./stageDecor.mjs";
import { CREDIT_LOGO,creditFrame,makeCreditTextures } from "./stageCredits.mjs";
import { keyLabel, movementDirs, normalizeKey, pace } from "./islandControls.mjs";
import { angleDelta, automaticThird, jumpDuration, jumpHeight, strideFrames } from "./islandMotion.mjs";
import { danceLift } from "./islandDances.mjs";
import { islandText } from "./islandSettings.mjs";
import { mobileLayout } from "./islandOrientation.mjs";
import { visibleIslandSpeech } from "./islandChat.mjs";
import { hearthCenter,hearthRug } from "./holidayHearth.mjs";
import { cabinDecor,stagePineDoor } from "./cabinDecor.mjs";
import { duetSignal,emotePose,islandMotionCommon,loopingEmote,peerTrackAt,recordPeerTrack,soloName,stepPairedLeader,strideAt } from "./islandEmotes.mjs";
import { duetArmGoals,frameIslandDuets } from "./islandPairMotion.mjs";
import { firstPersonViewEffect } from "./firstPersonEmote.mjs";
import { chatSwipeTarget, cleanTouchLayout, defaultTouchLayout, mixIslandMovement, neutralStick } from "./islandTouch.mjs";
import { ROOM_CAPACITY } from "./islandPresence.mjs";
import { ATLAS,PINATA,PINATA_BODY_MS,PINATA_HITS,PINATA_TOP,STAGE_SCREEN,drinkable,edible,giftGround,nearbyFiesta,pinataAt,shareable } from "./fiestaCatalog.mjs";
import { TABLE,ICE } from "./banquetCatalog.mjs";
import { cabinFloor,flyCabin,landCabin,readyCabinBody } from "./cabinJump.mjs";
import { banquetGeometry } from "./banquetDecor.mjs";
import { fiestaGeometry } from "./fiestaMeshes.mjs";
import { HOST_RADIUS,patrolFrame } from "./fiestaHosts.mjs";
import { paintFiesta } from "./fiestaRaster.mjs";
import { BackpackIcon,DiscordNotice,FiestaBag,FiestaHost,FiestaItem,FiestaMenu,PosadaTicket,fiestaActionLabel,fiestaNote } from "./FiestaUI";
import { venueObjects } from "./venueDecor.mjs";
import { cleanTicket,ticketSerial } from "./venuePlans.mjs";
import { makeVoicePoster } from "./voicePoster.mjs";
import FiestaPhotoBooth from "./FiestaPhotoBooth";
import useFiesta from "./useFiesta";
import fiesta from "./fiesta.module.css";
import styles from "./island.module.css";

const WIDTH = 366, HEIGHT = 220, EYE = HEIGHT * .68;
const rgb = (r,g,b,s) => `rgb(${r*s|0},${g*s|0},${b*s|0})`;
const trimColors = [[64,40,29],[113,74,49],[159,113,75]];
const {red:rugRed,dark:rugDark,light:rugLight,gold:rugGold,glint:rugGoldLight}=cabinRug;
const idleSocial={pairs:[],pending:[],available:false,send:()=>false};
const noSleep=new Set();
const surfaceUnder=(room,[x,y])=>room==="stage"?stageHeight(x,y):cabinFloor(x,y,.19);
const aboveGround=(room,point,jump=0)=>room==="cabin"?Math.max(0,jump-surfaceUnder(room,point)):jump;
function treeRug(u,v){
  const dx=u-CABIN_TREE[0],dy=v-CABIN_TREE[1],r2=dx*dx+dy*dy;
  if(r2>1.48*1.48)return null;
  if(r2>1.44*1.44)return rugDark;
  if(r2>1.35*1.35)return rugGold;
  if(r2>1.30*1.30)return rugDark;
  if(r2>1.20*1.20){
    const t=Math.atan2(dy,dx)*3.8197186;
    return Math.abs(t-Math.round(t))<.22?rugGoldLight:rugRed;
  }
  if(r2>1.17*1.17)return rugGold;
  return ((Math.floor(u*31)+Math.floor(v*31))&3)===0?rugLight:rugRed;
}
const frames = new WeakMap();
const welcomeInks=new Map();
function welcomeMat(doc,u,v,english=false){
  const dx=u-7,dy=v-8.16;
  if(Math.abs(dx)>2.05||Math.abs(dy)>.77)return null;
  const edge=Math.min(2.05-Math.abs(dx),.77-Math.abs(dy));
  if(edge<.032)return rugDark;
  if(edge<.10)return rugGold;
  if(edge<.15)return rugDark;
  if(edge<.21)return ((Math.floor((u+v)*24)&3)<2)?rugGoldLight:rugRed;
  let welcomeInk=welcomeInks.get(english);
  if(!welcomeInk){
    const label=doc.createElement("canvas");
    label.width=224;label.height=64;
    const pen=label.getContext("2d",{willReadFrequently:true});
    if(pen){
      pen.fillStyle="#fff";
      pen.font="italic bold 36px Georgia, serif";
      pen.textAlign="center";pen.textBaseline="middle";
      pen.fillText(english?"Welcome":"Bienvenid@",112,34,214);
      pen.lineWidth=1.5;
      pen.beginPath();
      pen.moveTo(26,52);pen.bezierCurveTo(76,58,154,45,200,52);pen.strokeStyle="#fff";pen.stroke();
      welcomeInk=pen.getImageData(0,0,224,64).data;welcomeInks.set(english,welcomeInk);
    }
  }
  const c=Math.floor((dx/3.5+.5)*224),r=Math.floor((dy/1.02+.5)*64);
  if(welcomeInk&&c>=0&&c<224&&r>=0&&r<64&&welcomeInk[(r*224+c)*4+3]>115)return rugGoldLight;
  return ((Math.floor(u*31)+Math.floor(v*31))&3)===0?rugLight:rugRed;
}

function drawRoom(canvas, [x,y], angle, {horizon:logicalHorizon,eye,focal:logicalFocal,plane}, room, showCrosshair,fireTime=0,festive=null) {
  const ctx = canvas?.getContext("2d", { alpha:false });
  if (!ctx) return;
  const width=canvas.width,height=canvas.height||HEIGHT,renderScale=height/HEIGHT;
  const horizon=logicalHorizon*renderScale,focal=logicalFocal*renderScale;
  const fx=Math.cos(angle), fy=Math.sin(angle);
  const onStage=room==="stage",hearthY=hearthCenter(room),flicker=.086+.021*Math.sin(fireTime*6);
  let buffer=frames.get(canvas);
  if(!buffer||buffer.colors.width!==width||buffer.colors.height!==height){buffer={colors:ctx.createImageData(width,height),depth:new Float32Array(width*height)};frames.set(canvas,buffer);}
  const {colors,depth}=buffer;
  const data = colors.data;
  for(let col=0;col<width;col++){
    const lateral=(2*(col+.5)/width-1)*plane;
    const dx=fx-fy*lateral, dy=fy+fx*lateral;
    const hit=wallHit(x,y,dx,dy);
    const wire=holidayWire(hit.side===0?(dx>0?14+hit.across:46-hit.across):(dy>0?37-hit.across:hit.across));
    const [lightR,lightG,lightB]=wire.palette[1];
    const doorFeature=hit.side===0&&!onStage&&dx>0?sideWallFeature(hit.across):
      hit.side===1&&(!onStage||dy>0)?northWallFeature(hit.across):null;
    const opening=hit.side===1&&dy<0&&doorFeature==="door"?null:doorFeature;
    const faces=onStage?nearDeckFaces(x,y,dx,dy,hit.distance):null;
    const wallTop=onStage?THEATER_TOP:gableHeight(x+dx*hit.distance);
    const pitched=onStage?null:gableProjection(x,dx);
    const top=horizon-focal*(wallTop-eye)/hit.distance, bottom=horizon+focal*(1+eye)/hit.distance;
    for(let row=0;row<height;row++){
      let color,shade,index=-1,floorSurface=false,glow=0,fireGlow=0,viewDepth=hit.distance;
      if(row>=top && row<=bottom){
        const z=eye+(horizon-row)*hit.distance/focal;
        const seam=hit.across%3.5;
        const beam=z>CABIN_ROOF-.14 || z<-.90;
        const stud=seam<.12 && z<CABIN_ROOF-.12;
        color=onStage&&hit.side===1&&dy<0?stageBackWall(hit.across,z):
          (opening&&(!onStage||opening==="door")?featureColor(opening,hit.across,z):null)??(onStage?theaterWall(hit.across,z,hit.side):null);
        if(!color){
          if(!onStage&&hit.side===1&&z>=CABIN_ROOF)color=gableEndColor(hit.across,z);
          else if(beam||stud) color=trimColors[stud?(seam<.035?0:1):z>CABIN_ROOF-.05?0:z<-.97?2:1];
          else index=logIndex(hit.across+(hit.side===0?2.4:0),z);
        }
        shade=Math.max(.70,1-hit.distance*.021)*(hit.side===0?.87:1);
        if(!onStage&&z>1.38&&z<1.79){
          const lamp=holidayBulb(wire,z);
          if(lamp){color=lamp;index=-1;shade=.96;}
          else glow=Math.max(0,.23-Math.abs(wire.bx)*1.42-Math.abs(z-wire.by+.095)*1.22);
        }
      } else {
        const floor=row>horizon;
        const distance=!floor&&pitched
          ?gableDistance(pitched,eye,(horizon-row)/focal,hit.distance)
          :focal*(floor?1+eye:wallTop-eye)/Math.max(1,Math.abs(row-horizon));
        const u=x+dx*distance, v=y+dy*distance;
        viewDepth=Math.min(viewDepth,distance);
        if(floor){
          color=onStage?theaterFloor(u,v):hearthRug(u,v,room)??treeRug(u,v)??welcomeMat(canvas.ownerDocument,u,v,festive?.english);
          if(!color){index=floorIndex(u,v);floorSurface=true;}
        }
        else color=onStage?theaterCeiling(u,v):gableRoofColor(u,v);
        shade=Math.max(.58,1-distance*.025)*(floor?1:.92);
        if(floor&&festive&&!onStage){
          const tu=u-CABIN_TREE[0],tv=v-CABIN_TREE[1],gu=u-12.45,gv=(v-7.17)*.62;
          if(tu*tu+tv*tv<1.26)shade*=.72+.22*(tu*tu+tv*tv)/1.26;
          if(gu*gu/1.45+gv*gv<1.27)shade*=.81;
          fireGlow=Math.max(0,1-Math.hypot((u-.70)*.58,(v-hearthY)*.69))*flicker;
        }
      }
      if(onStage&&row>horizon){
        const slope=(row-horizon)/focal;
        let deckDepth=viewDepth;
        for(const deck of STAGE){
          const t=(eye+1-deck.top)/slope;
          if(t>0&&t<deckDepth&&inDeck(x+dx*t,y+dy*t,deck)){
            deckDepth=t;index=-1;color=theaterDeckTop(deck,x+dx*t,y+dy*t);
          }
        }
        for(const face of faces){
          const height=eye+1-slope*face.depth;
          if(face.depth<deckDepth&&height>=0&&height<=face.top){
            deckDepth=face.depth;index=-1;color=theaterDeckFace(face.u,face.top-height,face.top);
          }
        }
        if(deckDepth<viewDepth){shade=Math.max(.73,1-deckDepth*.022);viewDepth=deckDepth;}
      }
      const i=(row*width+col)*4;
      const texture=floorSurface?sampleFloor:sampleLog;
      const far=index>=0?Math.max(0,Math.min(.29,(hit.distance-5)*.051)):0;
      const keep=1-far;
      data[i]=(index<0?color[0]:texture(index)*keep+117*far)*shade+glow*lightR+fireGlow*255;
      data[i+1]=(index<0?color[1]:texture(index+1)*keep+75*far)*shade+glow*lightG+fireGlow*142;
      data[i+2]=(index<0?color[2]:texture(index+2)*keep+49*far)*shade+glow*lightB+fireGlow*59;
      data[i+3]=255;
      if(festive||onStage)depth[row*width+col]=viewDepth;
    }
  }
  if(festive||onStage){
    const time=Date.now(),list=onStage?[...stageGeometry,stagePineDoor,...(festive?.micOnStand!==false?[stageMic]:[]),...banquetGeometry(time,festive?.reduced,festive?.english),...(festive?.venue??[])]:
      [...fiestaGeometry(festive.pinata,time+festive.offset,festive.reduced,festive.pinataPass),...cabinDecor(time,festive.reduced),...(festive?.venue??[])];
    const atlas=onStage?{...festive?.atlas,credits:festive?.credits?.[creditFrame(time-(festive?.creditsFrom??0))]}:{...festive.atlas,notice:festive.notice};
    paintFiesta(data,depth,width,height,[x,y],angle,{horizon,eye,focal,plane},list,atlas,festive?.reduced?0:(time%60_000)/1000);
  }
  ctx.putImageData(colors,0,0);
  if(showCrosshair){
    ctx.fillStyle=rgb(255,222,159,.87);
    const mid=Math.floor(width/2);
    ctx.fillRect(mid-3*renderScale,height/2,7*renderScale,Math.round(renderScale)); ctx.fillRect(mid,height/2-3*renderScale,Math.round(renderScale),7*renderScale);
  }
  return {depth,width,height,logicalHeight:HEIGHT};
}

function useRoomDevice(){
  const [device,setDevice]=useState({touch:false,orientation:"portrait"});
  useEffect(()=>{
    const coarse=window.matchMedia("(pointer: coarse)"),wide=window.matchMedia("(orientation: landscape)");
    const hardware=window.screen?.orientation;
    const read=()=>{const next=mobileLayout(window);setDevice(old=>old.touch===next.touch&&old.orientation===next.orientation?old:next);};
    read();
    hardware?.addEventListener?.("change",read);window.addEventListener("orientationchange",read);window.addEventListener("resize",read);
    for(const query of [coarse,wide]){
      if(query.addEventListener)query.addEventListener("change",read);else query.addListener?.(read);
    }
    return ()=>{hardware?.removeEventListener?.("change",read);window.removeEventListener("orientationchange",read);window.removeEventListener("resize",read);for(const query of [coarse,wide]){
      if(query.removeEventListener)query.removeEventListener("change",read);else query.removeListener?.(read);
    }};
  },[]);
  return device;
}

function HudIcon({name}){
  return <svg className={styles.hudIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {name==="gear"?<><path d="M10 3h4l.64 2.36 1.72.99 2.36-.64 2 3.46-1.73 1.73v2.2l1.73 1.73-2 3.46-2.36-.64-1.72.99L14 21h-4l-.64-2.36-1.72-.99-2.36.64-2-3.46L5 13.1v-2.2L3.28 9.17l2-3.46 2.36.64 1.72-.99L10 3z"/><circle cx="12" cy="12" r="3.1"/></>:
      name==="person"?<><circle cx="12" cy="7" r="3.55"/><path d="M5 20v-2.3a4.7 4.7 0 0 1 4.7-4.7h4.6a4.7 4.7 0 0 1 4.7 4.7V20Z"/></>:
        name==="hanger"?<path d="M10 7a2 2 0 1 1 3.2 1.6L12 10v1m0 0-8.4 4.7a1.5 1.5 0 0 0 .7 2.8h15.4a1.5 1.5 0 0 0 .7-2.8L12 11Z"/>:
        <path d="M4 5h16v11h-8l-5 3v-3H4zM8 9h8m-8 3h6"/>}
  </svg>;
}

function SceneActor({id,sprite,children,labels,local=false}){
  const {center,feet,floor,height,width,depth,opacity}=sprite;
  const placement={left:`${center*100}%`,top:`${feet/HEIGHT*100}%`,width:`${width*100}%`,height:`${height*100}%`};
  return <div className={styles.localFigure} data-scene-depth={[center,feet,floor,height,width,depth].join(",")} style={{opacity}}>
    <svg className={styles.clipDefinition} width="0" height="0" aria-hidden="true"><defs><clipPath id={id} clipPathUnits="objectBoundingBox"><path data-mask-path=""/></clipPath></defs></svg>
    <div aria-hidden="true" className={styles.localShadow} style={{left:placement.left,top:`${floor/HEIGHT*100}%`,width:`${width*42}%`,height:`${height*8}%`}}/>
    <div className={`${styles.roomBillboard} ${local?styles.localBillboard:""}`} data-actor-body="" style={placement}>{children}</div>
    {labels&&<div className={`${styles.roomBillboard} ${styles.actorAnnotations}`} style={placement} data-actor-labels="">{labels}</div>}
  </div>;
}

export default function PerspectiveRoom({ players, myId, position, clock, move, room, changeRoom, changing, avatar, turnAvatar, settings, screen, discord, connected, notice, chatPanel, chatOpen, setChatOpen, chatReady, onEditAvatar, editorOpen, onReturnHome,social=idleSocial,supabase,markActivity,sleepy=noSleep,serverOffset=0,sampledRoom=false,fiestaVisit=null,flushFiestaMove,selectedItem="",setSelectedItem }) {
  const {ui,mode,setMode,bindings,play,updateUI}=settings;
  const t=islandText(ui.language);
  const {touch,orientation}=useRoomDevice();
  const entryFacing=room==="cabin"&&position[1]===1?Math.PI/2:cameraAngle;
  const [angle,setAngle]=useState(entryFacing);
  const [wheel,setWheel]=useState(false),[card,setCard]=useState(null),[duoPick,setDuoPick]=useState(null);
  const [solo,setSolo]=useState(null),soloState=useRef(null),[poseTime,setPoseTime]=useState(()=>Date.now());
  const pairedRef=useRef(null),peerTracks=useRef(new Map()),pairMemory=useRef(new Map());
  const formation=useRef(null),animateUntil=useRef(0),[pairHint,setPairHint]=useState(0);
  const sendSocial=useRef(social.send);
  sendSocial.current=social.send;
  const [pitch,setPitch]=useState(0);
  const [[renderWidth,renderHeight],setRenderSize]=useState([WIDTH,HEIGHT]);
  const [sceneWidth,setSceneWidth]=useState(WIDTH);
  const [reducedMotion,setReducedMotion]=useState(false);
  const heading=useRef(entryFacing);
  const [anchor,setAnchor]=useState(()=>position.map((value)=>value+.5));
  const [fiestaPanel,setFiestaPanel]=useState(null),[fiestaAtlas,setFiestaAtlas]=useState(null);
  const [hostDelay,setHostDelay]=useState({});
  const [credits,setCredits]=useState(null),[voicePoster,setVoicePoster]=useState(null),[transfer,setTransfer]=useState(null),seenDelivery=useRef(null);
  const creditsFrom=useRef(Date.now());
  const patrol=useRef(null),roaming=useRef([]);
  const game=useFiesta({supabase,visitId:fiestaVisit,room,flushMovement:flushFiestaMove,point:anchor,lanternOpen:fiestaPanel?.kind==="bag",
    canReceive:players.some(p=>p.user_id!==myId&&Math.hypot(p.x+.5-anchor[0],p.y+.5-anchor[1])<=2.50)});
  const canPerform=game.stageRole==="creator"||game.stageRole==="admin",stageAccess=useRef(false);
  stageAccess.current=canPerform;
  const held=game.items.find(i=>i.id===selectedItem)??null;
  const ticket=game.ready?game.ticket:cleanTicket(players.find(p=>p.user_id===myId)?.ticket_number);
  useEffect(()=>{
    if(solo?.id==="sing"&&held?.kind!=="mic"){soloState.current=null;setSolo(null);}
  },[solo?.id,held?.kind]);
  const showPassing=solo?.id==="give"&&Math.max(poseTime,clock)-solo.started<355;
  const showReceiving=solo?.id==="receive"&&game.items.some(item=>item.id===solo.item?.id);
  const shownHeld=(solo?.id==="eat"||showPassing||showReceiving)?solo.item??held:held,equipped=useRef(held);
  equipped.current=shownHeld;
  useEffect(()=>{
    const atlas=new Image();let active=true;
    atlas.onload=()=>{
      if(!active)return;
      const tile=document.createElement("canvas");tile.width=room==="cabin"?480:960;tile.height=room==="cabin"?320:540;
      const ctx=tile.getContext("2d",{willReadFrequently:true});if(!ctx)return;
      ctx.drawImage(atlas,0,0,tile.width,tile.height);
      const image=ctx.getImageData(0,0,tile.width,tile.height);
      setFiestaAtlas(room==="cabin"?{paintings:image}:{screen:image});
    };
    atlas.src=room==="cabin"?ATLAS:STAGE_SCREEN;
    return ()=>{active=false;atlas.onload=null;};
  },[room]);
  useEffect(()=>{
    let active=true;const logo=new Image();
    const make=asset=>room==="stage"?setCredits(makeCreditTextures(document,asset,t)):setVoicePoster(makeVoicePoster(document,asset,t));
    make(null);logo.onload=()=>{if(active)make(logo);};logo.src=CREDIT_LOGO;
    return ()=>{active=false;logo.onload=null;};
  },[room,t]);
  useEffect(()=>{
    if(!game.status||fiestaPanel)return;
    const timer=setTimeout(game.clearMessage,game.status==="setup"?6500:3400);
    return ()=>clearTimeout(timer);
  },[game.status,game.clearMessage,fiestaPanel]);
  const [autoThird,setAutoThird]=useState(true);
  const prefersThird=mode==="third"||(mode==="auto"&&autoThird);
  const view=useRef({third:prefersThird,mode});
  const actorHeading=useRef(entryFacing);
  const [facing,setFacing]=useState(entryFacing);
  const [gait,setGait]=useState(0);
  const jumpStarted=useRef(null);
  const cabinBody=useRef(readyCabinBody()),cabinJump=useRef(false),pinataLive=useRef(true),pinataWalk=useRef({near:false,pass:null});
  const [jump,setJump]=useState(()=>room==="cabin"?cabinFloor(...anchor):0);
  const manualAt=useRef(-Infinity);
  const [walking,setWalking]=useState(false);
  const [running,setRunning]=useState(false);
  const [drop,setDrop]=useState(0);
  const dropPosition=useRef(0);
  const [menu,setMenu]=useState(false);
  const [draftLayout,setDraftLayout]=useState(null),[countHelp,setCountHelp]=useState(false);
  const editing=Boolean(draftLayout);
  const clipId=useId(), chatId=useId(), menuId=useId(), helpId=useId(), countId=useId();
  const chatTab=useRef(null), chatDrawer=useRef(null), editDone=useRef(null), focusNext=useRef(null), avatarButton=useRef(null);
  const chatGesture=useRef(null),skipChatClick=useRef(false);
  const [touchRun,setTouchRun]=useState(false);
  const [touchCrouch,setTouchCrouch]=useState(false);
  const touchModes=useRef({run:false,crouch:false});
  const heldModes=useRef(new Set());
  const avatarPosition=useRef(anchor);
  useEffect(()=>{
    if(room!=="stage"||!game.ready||canPerform||!onPerformanceDeck(...avatarPosition.current))return;
    // Also handle a role being revoked while a player is already on the deck.
    avatarPosition.current=STAIR_LANDING;setAnchor(STAIR_LANDING);jumpStarted.current=null;setJump(0);
  },[canPerform,game.ready,room]);
  const canvas=useRef(null), region=useRef(null), roomViewport=useRef(null), pointer=useRef(null),suppressAvatarClick=useRef(false);
  const duetPan=useRef({id:null,yaw:0});
  const roomPaint=useRef({last:-Infinity,cost:0,snapshot:null,width:0,delay:0});
  const floorSlap=useRef("");
  const pressed=useRef(new Map()),nudge=useRef(null),stick=useRef(neutralStick),brake=useRef(false);
  const blocked=menu||editing||chatOpen||editorOpen||wheel||Boolean(card)||Boolean(fiestaPanel), inputBlocked=useRef(blocked);
  inputBlocked.current=blocked;
  const pushStick=useCallback(vector=>{stick.current=vector;},[]);
  useEffect(()=>{
    const media=window.matchMedia("(prefers-reduced-motion: reduce)"),sync=()=>setReducedMotion(media.matches);
    sync();media.addEventListener?.("change",sync);
    return ()=>media.removeEventListener?.("change",sync);
  },[]);
  const clearMovement=useCallback(()=>{
    pressed.current.clear();heldModes.current.clear();nudge.current=null;stick.current=neutralStick;
    pointer.current=null;brake.current=true;
  },[]);
  const now=Math.max(poseTime,clock);
  const available=pinataAt(game.pinata,now+game.offset),pinataSolid=!available.broken||now+game.offset-available.broken<PINATA_BODY_MS;
  pinataLive.current=pinataSolid;
  const crowd=players.filter(p=>p.user_id!==myId);
  const speaking=fiestaPanel?.kind==="host"?fiestaPanel.host:null;
  if(room==="cabin")patrol.current=patrolFrame(now,patrol.current,anchor,speaking,hostDelay);
  const hosts=room==="cabin"?patrol.current.hosts:[];
  roaming.current=hosts.map(h=>({...h,radius:HOST_RADIUS}));
  const fiestaPick=nearbyFiesta({point:anchor,angle,held,items:game.items,pinata:game.pinata,room,now:now+game.offset,hosts});
  useLayoutEffect(()=>{
    const at=Date.now(),tracks=new Map();
    let changed=peerTracks.current.size!==players.filter(player=>player.user_id!==myId).length;
    for(const player of players){
      if(player.user_id===myId)continue;
      const previous=peerTracks.current.get(player.user_id);
      const track=recordPeerTrack(previous,islandMotionCommon(player,room,serverOffset,pinataSolid),at,room,sampledRoom,pinataSolid);
      if(previous!==track)changed=true;
      tracks.set(player.user_id,track);
    }
    peerTracks.current=tracks;
    if(changed){animateUntil.current=at+430;setPoseTime(at);}
  },[players,myId,room,serverOffset,sampledRoom,pinataSolid]);
  const animateActors=Boolean(room==="cabin"||crowd.length||solo||social.pairs.length||social.pending.length||pairHint>now);
  const inMotion=(id,started)=>id==="sit"?now-started<310:Boolean(emotePose(id,started,now));
  const quickPoses=Boolean(social.pairs.some(p=>p.kind==="hug"||now-p.started<650)||solo&&inMotion(solo.id,solo.started)||crowd.some(p=>inMotion(soloName(p.motion?.[6]),p.motion?.[7]-serverOffset)));
  useEffect(()=>{
    if(!animateActors)return;
    let raf,last=0;
    const tick=time=>{
      const at=Date.now(),interval=quickPoses||at<animateUntil.current?(sampledRoom?34:15):122;
      if(!document.hidden&&time-last>=interval){last=time;setPoseTime(at);}
      raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(raf);
  },[animateActors,quickPoses,sampledRoom]);
  const actors=new Map(crowd.map(p=>{
    const info=islandMotionCommon(p,room,serverOffset,pinataSolid),track=peerTracks.current.get(p.user_id);
    if(track&&now){
      const pose=peerTrackAt(track,now,room,pinataSolid);
      Object.assign(info,pose);
      if(!pose.walking)info.running=false;
    }
    info.look=p.look;
    return [p.user_id,info];
  }));
  const localActor={point:anchor,heading:facing,walking,running,crouch:solo?.id==="sit"?0:drop/.4,jump,emote:solo?.id,
    started:solo?.started??0,gait,look:avatar};
  actors.set(myId,localActor);
  pairMemory.current=frameIslandDuets(actors,social.pairs,pairMemory.current,now,room,myId,formation.current);
  pairedRef.current=localActor.link??null;
  // The camera and the companion use the same sampled formation, including
  // when viewed by the follower. No extra frame of lag between their feet.
  const pivot=localActor.point;
  const ground=surfaceUnder(room,pivot);
  const duetMate=localActor.link&&actors.get(localActor.link.lead?localActor.link.pair.follower:localActor.link.pair.leader);
  const cameraBodies=roaming.current;
  const boom=(prefersThird||mode==="auto")?followCamera(pivot,angle,room,ui.cameraDistance,pinataSolid,ground,cameraBodies):pivot;
  const boomDistance=Math.hypot(boom[0]-pivot[0],boom[1]-pivot[1]);
  const thirdPerson=prefersThird&&boomDistance>.80;
  view.current={third:thirdPerson,mode};
  useEffect(()=>{if(mode==="auto")setAutoThird(prev=>automaticThird(prev,boomDistance));},[mode,boomDistance]);
  const firstPose=!thirdPerson?(localActor.duet?.id==="hug"?localActor.duet:emotePose(solo?.id,solo?.started,now)):null;
  const feedback=firstPersonViewEffect(firstPose,reducedMotion);
  const danceEye=reducedMotion?0:danceLift(firstPose)*.53;
  const duetView=!thirdPerson&&duetMate&&localActor.link?.valid?duetCamera(localActor,duetMate,localActor.link.pair.kind,angle,room,ground+1,pinataSolid,cameraBodies):null;
  const camera=thirdPerson?boom:duetView?.camera??pivot;
  const activePair=localActor.link?.pair.id??null;
  if(duetPan.current.id!==activePair)duetPan.current={id:activePair,yaw:0};
  const sceneAngle=duetView?duetView.angle+duetPan.current.yaw:angle;
  const aspectScale=sceneWidth/WIDTH;
  const framing=thirdPerson?thirdPersonFrame(boomDistance,ground,pitch,HEIGHT,aspectScale):{
    horizon:horizonAt(HEIGHT,pitch-feedback.nod), eye:(room==="stage"?stageViewHeight(...pivot)+jump*.82:ground+aboveGround(room,pivot,jump)*.82)+danceEye-Math.min(.78,drop+feedback.drop),
    focal:EYE,plane:CAMERA_PLANE*aspectScale,
  };
  const {eye,horizon,focal,plane}=framing;
  const [cameraX,cameraY]=camera;
  useEffect(()=>{
    region.current?.focus({preventScroll:true});
    if(!region.current||typeof ResizeObserver==="undefined")return;
    const observer=new ResizeObserver(([{contentRect:{width,height}}])=>{
      if(width>0&&height>0){
        const units=HEIGHT*width/height;
        setSceneWidth(units);
        const pixels=Math.round(Math.max(220,Math.min(touch?299:362,height*.62)));
        setRenderSize([Math.round(Math.max(92,Math.min(touch?830:1100,width*pixels/height))),pixels]);
      }
    });
    observer.observe(region.current);
    return ()=>observer.disconnect();
  },[touch]);
  const paintRoom=useCallback(()=>{
    const state=roomPaint.current,at=performance.now(),snapshot=state.snapshot;
    if(!snapshot||!canvas.current||document.hidden)return;
    state.last=at;state.width=canvas.current.width;state.height=canvas.current.height;
    const pass=pinataWalk.current.pass;
    state.depthFrame=drawRoom(canvas.current,snapshot.camera,snapshot.angle,snapshot.framing,snapshot.room,snapshot.crosshair,snapshot.reduced?0:at/1000,
      {...snapshot.fiesta,hosts:patrol.current?.hosts,pinataPass:pass?{...pass,at:pass.at+snapshot.fiesta.offset}:null});
    state.lastView=snapshot;
    applySceneDepth(region.current,state.depthFrame);
    state.cost=state.cost*.65+(performance.now()-at)*.35;
  },[]);
  useLayoutEffect(()=>{
    const state=roomPaint.current,point=[cameraX,cameraY];
    state.snapshot={camera:point,angle:sceneAngle,framing:{eye,horizon,focal,plane},room,crosshair:!thirdPerson,reduced:reducedMotion,
      fire:room==="cabin"&&[-1.25,0,1.25].some(offset=>project([.6,hearthCenter(room)+offset],point,sceneAngle,plane)),
      fiesta:{pinata:game.pinata,offset:game.offset,reduced:reducedMotion,atlas:fiestaAtlas,speaking,hostDelay,credits,micOnStand:game.micOnStand,
        notice:voicePoster,venue:venueObjects(room),english:ui.language==="en",creditsFrom:creditsFrom.current,
        live:room==="stage"?[[7,.65],[TABLE.x,TABLE.y],[ICE.x,ICE.y]].some(p=>project(p,point,sceneAngle,plane)):Boolean(project(CABIN_TREE,point,sceneAngle,plane)),
        visible:room==="cabin"&&Boolean(project(PINATA,point,sceneAngle,plane))}};
    const wait=(state.cost>14?53:state.cost>7?31:0)-(performance.now()-state.last);
    const previous=state.lastView,angleChanged=previous&&Math.abs(angleDelta(sceneAngle,previous.angle))>.086;
    const moved=previous&&Math.hypot(cameraX-previous.camera[0],cameraY-previous.camera[1])>.21;
    if(wait<=0||state.width!==renderWidth||state.height!==renderHeight||!previous||previous.room!==room||previous.crosshair===thirdPerson||angleChanged||moved){clearTimeout(state.delay);state.delay=0;paintRoom();}
    else if(!state.delay)state.delay=window.setTimeout(()=>{state.delay=0;paintRoom();},wait);
  },[cameraX,cameraY,sceneAngle,horizon,room,eye,focal,plane,thirdPerson,renderWidth,renderHeight,reducedMotion,paintRoom,game.pinata,game.offset,game.micOnStand,fiestaAtlas,speaking,hostDelay,credits,voicePoster,ui.language]);
  useLayoutEffect(()=>{
    const state=roomPaint.current;
    if(state.lastView?.room===room&&state.lastView.crosshair!==thirdPerson)applySceneDepth(region.current,state.depthFrame);
  });
  useEffect(()=>{
    const state=roomPaint.current;
    const fire=window.setInterval(()=>{
      const snapshot=state.snapshot,late=performance.now()-state.last,f=snapshot?.fiesta;
      if(!snapshot||document.hidden)return;
      const clock=Date.now()+(f?.offset??0),p=f?.pinata;
      const recent=f?.visible&&p&&(clock-p.impact<1440||p.broken&&clock-p.broken<2950||Date.now()-(pinataWalk.current.pass?.at??0)<1470);
      const reset=f?.visible&&p?.broken&&clock>=p.broken+20000&&state.resetRound!==p.round;
      if(reset)state.resetRound=p.round;
      const hostsVisible=snapshot.room==="cabin"&&patrol.current?.hosts.some(h=>project(h.point,snapshot.camera,snapshot.angle,snapshot.framing.plane));
      const showingCredits=snapshot.room==="stage"&&f?.credits&&Boolean(project([7,.5],snapshot.camera,snapshot.angle,snapshot.framing.plane));
      const slide=showingCredits?creditFrame(Date.now()-f.creditsFrom):-1,changedSlide=slide!==state.credit;
      if(changedSlide)state.credit=slide;
      if(reset||showingCredits&&changedSlide||hostsVisible&&late>=Math.max(snapshot.reduced?160:71,state.cost*2.7)||!snapshot.reduced&&(
        recent&&late>=Math.max(45,state.cost*1.8)||(snapshot.fire||f?.live)&&late>=Math.max(snapshot.room==="stage"?150:125,state.cost*2.8)))paintRoom();
    },46);
    return ()=>{clearInterval(fire);clearTimeout(state.delay);state.delay=0;};
  },[paintRoom]);
  useEffect(()=>{
    const target=focusNext.current;
    if(!target||target==="avatar"&&editorOpen)return;
    focusNext.current=null;
    const node=target==="chat"?chatDrawer.current?.querySelector("input"):target==="tab"?chatTab.current:
      target==="edit"?editDone.current:target==="avatar"?avatarButton.current:region.current;
    node?.focus({preventScroll:true});
  },[chatOpen,editing,menu,editorOpen,wheel,card,fiestaPanel]);
  useEffect(()=>{if(blocked)clearMovement();},[blocked,clearMovement]);
  useEffect(()=>{
    const viewport=window.visualViewport, el=roomViewport.current;
    if(!touch||!chatOpen||!viewport||!el)return;
    const clear=()=>{
      el.style.removeProperty("--chat-lift");el.style.removeProperty("--chat-space");
      delete el.dataset.chatCompact;
    };
    const fit=()=>{
      // A mobile keyboard can cover the bottom of a fullscreen scene without
      // resizing its layout viewport. Keep the composer in the visible part.
      const rect=el.getBoundingClientRect();
      const bottom=viewport.offsetTop+viewport.height-4;
      const visible=Math.min(rect.bottom,bottom)-Math.max(rect.top,viewport.offsetTop);
      if(viewport.scale>1.05||visible<50||bottom>=rect.bottom){clear();return;}
      el.style.setProperty("--chat-lift",`${rect.bottom-bottom}px`);
      el.style.setProperty("--chat-space",`${visible}px`);
      if(visible<96)el.dataset.chatCompact="true";else delete el.dataset.chatCompact;
    };
    fit();
    viewport.addEventListener("resize",fit);
    viewport.addEventListener("scroll",fit);
    window.addEventListener("scroll",fit,true);
    return ()=>{
      viewport.removeEventListener("resize",fit);
      viewport.removeEventListener("scroll",fit);
      window.removeEventListener("scroll",fit,true);
      clear();
    };
  },[touch,chatOpen,orientation,screen?.mode]);
  useEffect(()=>{
    const el=region.current;
    const zoom=(event)=>{
      if(mode==="first"||blocked||document.activeElement!==el||event.ctrlKey||event.metaKey||!event.deltaY)return;
      event.preventDefault();
      updateUI(previous=>({cameraDistance:previous.cameraDistance+Math.sign(event.deltaY)*.16}));
    };
    el?.addEventListener("wheel",zoom,{passive:false});
    return ()=>el?.removeEventListener("wheel",zoom);
  },[mode,blocked,updateUI]);
  useEffect(()=>{
    let frame, previous=0, vx=0, vy=0, wasMoving=false, wasRunning=false,distance=0,lastStep=0,soundDistance=0,wasJump=0,stoppedAt=0;
    let lastLink=null,release=null,noSpace=null;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    const face=(angle)=>{
      if(Math.abs(angleDelta(angle,actorHeading.current))<.002)return;
      actorHeading.current=angle;setFacing(angle);turnAvatar?.(angle);
    };
    const tick=(now)=>{
      const dt=previous?Math.min(.05,(now-previous)/1000):0;
      const epoch=Date.now();
      previous=now;
      if(brake.current){
        vx=0;vy=0;brake.current=false;
        if(wasMoving){wasMoving=false;setWalking(false);}
      }
      const link=pairedRef.current,trail=Boolean(link&&!link.lead), hugging=link?.pair.kind==="hug";
      if(lastLink&&link?.pair.id!==lastLink.pair.id){
        release={signal:duetSignal(lastLink.pair.id,lastLink.side,true),until:epoch+1750};
        formation.current=null;vx=0;vy=0;
        if(!lastLink.lead){
          const floorSpot=pairMemory.current.get(lastLink.pair.id)?.target??lastLink.point;
          if(floorSpot&&floorSpot!==avatarPosition.current){avatarPosition.current=floorSpot;setAnchor(floorSpot);}
          clearMovement();
        }
        if(wasMoving){wasMoving=false;setWalking(false);}
      }
      lastLink=link;
      if(link?.lead&&link.valid&&formation.current?.id!==link.pair.id){
        formation.current={id:link.pair.id,side:link.side};
        face(link.heading);
      }
      if(link&&!link.valid&&!link.assembled&&link.ready&&epoch-link.pair.started>900&&noSpace!==link.pair.id){
        noSpace=link.pair.id;setPairHint(epoch+3200);void sendSocial.current("stop");
      }
      const dancing=loopingEmote(soloState.current?.id)&&soloState.current?.id!=="sing";
      const locked=inputBlocked.current||dancing||trail||hugging||link&&(!link.ready||!link.valid),dirs=locked?[]:[...pressed.current.values()];
      if(!locked&&!dirs.length&&nudge.current?.until>now)dirs.push(nudge.current.direction);
      const joystick=locked?neutralStick:stick.current;
      const [dx,dy]=mixIslandMovement(heading.current,walkVector(heading.current,dirs),joystick);
      const wantsMove=Math.hypot(dx,dy)>.001;
      if(wantsMove)markActivity?.();
      if(soloState.current&&((wantsMove&&!loopingEmote(soloState.current.id)&&!['eat','pinata','give','receive','ticketGive','sparkWave'].includes(soloState.current.id))||link||!emotePose(soloState.current.id,soloState.current.started,epoch))){
        soloState.current=null;setSolo(null);
      }
      if(link){jumpStarted.current=null;cabinJump.current=false;}
      const elapsed=jumpStarted.current===null?0:(now-jumpStarted.current)/1000;
      const isCabin=room==="cabin";
      if(isCabin)cabinBody.current=flyCabin(cabinBody.current,avatarPosition.current,dt,cabinJump.current);
      cabinJump.current=false;
      const airborne=isCabin?cabinBody.current.air:jumpStarted.current!==null&&elapsed<jumpDuration;
      if(!airborne)jumpStarted.current=null;
      let vert=isCabin?cabinBody.current.feet:airborne?jumpHeight(elapsed):0;
      const sitting=soloState.current?.id==="sit";
      const crouch=!airborne&&!link&&!sitting&&touchModes.current.crouch;
      const run=trail?link.running:!hugging&&!crouch&&(touchModes.current.run||heldModes.current.has("run"));
      const targetDrop=sitting?.50:crouch?.40:0;
      const eyeDrop=dropPosition.current;
      const nextDrop=reduced.matches?targetDrop:Math.abs(targetDrop-eyeDrop)<.002?targetDrop:eyeDrop+(targetDrop-eyeDrop)*(1-Math.exp(-dt*16));
      if(nextDrop!==eyeDrop){dropPosition.current=nextDrop;setDrop(nextDrop);}
      if(wasRunning!==run){wasRunning=run;setRunning(run);}
      if(trail||link&&(!link.ready||hugging||!link.valid)){vx=0;vy=0;}
      if(dt&&(wantsMove||vx||vy||trail)){
        const blend=reduced.matches?1:1-Math.exp(-dt*(wantsMove?18:28));
        const speed=link?run?3.32:2.51:pace(run,crouch);
        vx+=(dx*speed-vx)*blend;
        vy+=(dy*speed-vy)*blend;
        if(Math.hypot(vx,vy)<.04) { vx=0;vy=0; }
        const from=avatarPosition.current;
        let next;
        if(trail)next=link.point;
        else if(link){
          const facing=actorHeading.current,delta=wantsMove?angleDelta(Math.atan2(dy,dx),facing):0;
          const turn=Math.max(-dt*6.8,Math.min(dt*6.8,delta*(reduced.matches?1:1-Math.exp(-dt*15))));
          const step=stepPairedLeader(from,[vx*dt,vy*dt],facing,turn,link.pair.kind,room,link.side);
          next=step.point;face(step.heading);
        }else next=slidePosition(from,vx*dt,vy*dt,room,vert,pinataLive.current,roaming.current,stageAccess.current);
        if((trail||link)&&(roaming.current.length||room==="stage"&&!stageAccess.current))next=slidePosition(from,next[0]-from[0],next[1]-from[1],room,vert,pinataLive.current,roaming.current,stageAccess.current);
        const dxMoved=next[0]-from[0],dyMoved=next[1]-from[1],step=Math.hypot(dxMoved,dyMoved);
        const moved=step>.00001;
        if(moved){
          stoppedAt=now;
          avatarPosition.current=next;
          setAnchor(next);
          if(isCabin){
            const d=Math.hypot(PINATA[0]-next[0],PINATA[1]-next[1]),trigger=pinataWalk.current;
            if(d>1.68)trigger.near=false;
            const side=(next[0]-PINATA[0])*dyMoved-(next[1]-PINATA[1])*dxMoved;
            if(pinataLive.current&&d<1.18&&!trigger.near&&Math.abs(side)>.32*d*step){
              trigger.near=true;trigger.pass={at:epoch,side:side<0?-1:1};
            }
          }
          if(!airborne){
            distance+=step;
            const gait=trail?link.gait:Math.round(strideAt(distance)*4)/4%strideFrames;
            if(gait!==lastStep){lastStep=gait;setGait(gait);}
          }
          if(!airborne&&(wantsMove||trail)){
            soundDistance+=step;
            if(soundDistance>(run?.66:.55)){
              soundDistance=0;play(room==="stage"&&Math.abs(next[0]-7)<2.02?"stepCarpet":room==="cabin"?"stepWood":"step");
            }
          }
          if(!link&&view.current.third&&step>.004&&wantsMove){
            const wanted=Math.atan2(dyMoved,dxMoved), n=actorHeading.current+angleDelta(wanted,actorHeading.current)*(reduced.matches?1:1-Math.exp(-dt*19));
            face(n);
          }
        }
        const groundMotion=trail?link.walking:moved;
        if(wasMoving!==groundMotion){wasMoving=groundMotion;setWalking(groundMotion);}
      }
      if(isCabin){cabinBody.current=landCabin(cabinBody.current,avatarPosition.current);vert=cabinBody.current.feet;}
      if(wasJump!==vert){wasJump=vert;setJump(vert);}
      if(trail&&link.valid){
        face(link.heading);
        if(link.walking&&link.gait!==lastStep){lastStep=link.gait;setGait(link.gait);}
      }
      if(link&&!trail&&(!link.ready||hugging||!link.valid)&&wasMoving){
        wasMoving=false;setWalking(false);
      }
      const activeSolo=soloState.current;
      if(activeSolo?.id==="floorlaugh"){
        const age=epoch-activeSolo.started,cycle=Math.floor((age*.013+Math.PI)/(2*Math.PI)),key=`${activeSolo.started}:${cycle}`;
        if(age>950&&age<3190&&Math.sin(age*.013)<.03&&key!==floorSlap.current){floorSlap.current=key;play("floorSlap");}
      }
      const signal=link&&link.valid?duetSignal(link.pair.id,link.side):release&&release.until>epoch&&!activeSolo?release.signal:null;
      move(avatarPosition.current,{walking:wasMoving,running:run,crouch:link||sitting?0:nextDrop/.4,jump:vert,gait:lastStep,
        emote:activeSolo?.id,started:activeSolo?.started,held:equipped.current,signal});
      if(!locked&&view.current.mode==="auto"&&view.current.third&&!wantsMove&&!wasMoving&&!pointer.current&&
        now-stoppedAt>390&&now-manualAt.current>950){
        const delta=angleDelta(actorHeading.current,heading.current);
        if(Math.abs(delta)>.009){
          heading.current+=delta*(reduced.matches?1:1-Math.exp(-dt*5.8));
          setAngle(heading.current);
        }
      }
      frame=requestAnimationFrame(tick);
    };
    const clear=()=>{clearMovement();jumpStarted.current=null;cabinJump.current=false;};
    frame=requestAnimationFrame(tick);
    window.addEventListener("blur",clear);
    document.addEventListener("visibilitychange",clear);
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener("blur",clear);document.removeEventListener("visibilitychange",clear);};
  },[move,room,turnAvatar,play,clearMovement,markActivity]);
  function turn(amount){
    if(amount)markActivity?.();
    manualAt.current=performance.now();
    if(!thirdPerson&&pairedRef.current?.valid)duetPan.current.yaw=(duetPan.current.yaw+amount)%(Math.PI*2);
    heading.current=(heading.current+amount)%(Math.PI*2);setAngle(heading.current);
    if(!thirdPerson&&!pairedRef.current){actorHeading.current=heading.current;setFacing(heading.current);turnAvatar?.(heading.current);}
  }
  function look(amount){ setPitch((current)=>clampPitch(current+amount)); }
  function chooseCamera(next){
    if(next==="first"&&!pairedRef.current){actorHeading.current=heading.current;setFacing(heading.current);turnAvatar?.(heading.current);}
    setMode(next);
  }
  function toggleChat(open,source="key"){
    if(open===chatOpen)return;
    clearMovement();
    setCountHelp(false);
    if(open&&source!=="touch")focusNext.current="tab";
    if(!open)focusNext.current=source==="touch"?"tab":"scene";
    setChatOpen(open);
    play("tap",true);
  }
  function startJump(){
    if(jumpStarted.current!==null||cabinBody.current.air||cabinJump.current||inputBlocked.current||pairedRef.current||loopingEmote(soloState.current?.id))return;
    if(soloState.current){soloState.current=null;setSolo(null);}
    if(room==="cabin")cabinJump.current=true;else jumpStarted.current=performance.now();
    play("jump",true);
  }
  function toggleSettings(open){
    clearMovement();setCountHelp(false);
    if(open)play("tap",true);
    else focusNext.current=chatOpen?"tab":"scene";
    setMenu(open);
  }
  function touchAction(action){
    if(action==="jump"){startJump();return;}
    if(inputBlocked.current||pairedRef.current&&!pairedRef.current.lead)return;
    if(action==="interact"){
      if(portal&&!changing){void changeRoom();return;}
      if(exitDoor){void onReturnHome?.();return;}
      if(fiestaPick)void useFestival();
      else if(held?.kind==="stick")void swingStick(held);
      else if(held?.kind==="sparkler")waveSparkler();
      return;
    }
    if(action==="run"&&touchModes.current.crouch)return;
    const next=!touchModes.current[action];
    touchModes.current[action]=next;
    if(action==="run"){
      setTouchRun(next);
    }else{
      setTouchCrouch(next);
      if(next){touchModes.current.run=false;setTouchRun(false);}
    }
  }
  function beginLayout(){
    clearMovement();
    if(chatOpen)setChatOpen(false);
    focusNext.current="edit";
    setDraftLayout(cleanTouchLayout(ui.touchLayout));
    setMenu(false);
  }
  function moveControl(id,point){
    setDraftLayout(old=>old?cleanTouchLayout({...old,[orientation]:{...old[orientation],[id]:point}}):old);
  }
  function scalePad(value){
    setDraftLayout(old=>old?cleanTouchLayout({...old,[orientation]:{...old[orientation],padScale:value/100}}):old);
  }
  function finishLayout(save){
    if(save&&draftLayout)updateUI({touchLayout:draftLayout});
    focusNext.current="scene";
    setDraftLayout(null);
  }
  function openEmotes(){
    clearMovement();
    setCountHelp(false);
    if(chatOpen)setChatOpen(false);
    setWheel(true);
  }
  function closeEmotes(){focusNext.current="scene";setWheel(false);}
  function closeCard(){focusNext.current="scene";setCard(null);}
  function openFestivalPanel(kind,{host=null,startGiving=false,atStand=false}={}){
    clearMovement();setCountHelp(false);
    if(chatOpen)setChatOpen(false);
    game.clearMessage();setFiestaPanel({kind,host:host?{...host,heading:Math.atan2(anchor[1]-host.point[1],anchor[0]-host.point[0]),frozenAt:now}:null,startGiving,atStand});
    if(kind==="bag")game.refresh();
    play("tap",true);
  }
  function closeFestivalPanel(){
    if(speaking){const elapsed=Math.max(0,Date.now()-speaking.frozenAt);setHostDelay(prev=>({...prev,[speaking.id]:(prev[speaking.id]??0)+elapsed}));}
    focusNext.current="scene";setFiestaPanel(null);game.clearMessage();
  }
  const handPose=useCallback((id,item=null)=>{
    const active=soloState.current;
    const transfer=id==="give"||id==="receive";
    if(pairedRef.current||!transfer&&active&&['eat','pinata','give','receive','ticketGive','sparkWave'].includes(active.id)&&emotePose(active.id,active.started,Date.now()))return false;
    const action={id,started:Date.now(),item};soloState.current=action;setSolo(action);setPoseTime(action.started);return true;
  },[]);
  useEffect(()=>{
    const d=game.delivery;
    if(!d||seenDelivery.current===d.id)return;
    const item=game.items.find(i=>i.id===d.item);if(!item)return;
    seenDelivery.current=d.id;
    if(Math.abs(Date.now()+game.offset-d.at)>9000)return;
    setSelectedItem(item.id);handPose("receive",item);game.inform("received");play("receive");
  },[game.delivery,game.items,game.offset,game.inform,setSelectedItem,handPose,play]);
  async function swingStick(item){
    if(inputBlocked.current||game.busy||item?.kind!=="stick"||item.id!==held?.id||!handPose("pinata",item))return;
    markActivity?.();
    const canHit=room==="cabin"&&!pinataAt(game.pinata,Date.now()+game.offset).broken&&Math.hypot(PINATA[0]-anchor[0],PINATA[1]-anchor[1])<=1.43;
    if(!canHit){play("swish",true);return;}
    const degrees=Math.atan2(PINATA[1]-anchor[1],PINATA[0]-anchor[0]);
    actorHeading.current=degrees;setFacing(degrees);turnAvatar?.(degrees);setSelectedItem(item.id);
    const result=await game.act("hit",{item:item.id});
    play(result?.status==="broke"?"pinataBreak":result?.status==="hit"?"pinataHit":"swish",true);
  }
  async function consumeHeld(item,fromBag=false){
    if(!edible(item)||item.id!==held?.id||game.busy||pairedRef.current||!fromBag&&inputBlocked.current)return;
    const active=soloState.current;
    if(active&&['eat','pinata'].includes(active.id)&&emotePose(active.id,active.started,Date.now()))return;
    markActivity?.();
    const result=await game.act("eat",{item:item.id});
    if(result?.status!=="bitten"&&result?.status!=="ate")return;
    if(result.status==="ate")setSelectedItem(current=>current===item.id?"":current);
    if(fromBag){focusNext.current="scene";setFiestaPanel(null);}
    if(handPose("eat",item))play(drinkable(item)?"sip":"bite",true);
  }
  function equipPicked(result){
    const latest=result.items?.at(-1);if(latest)setSelectedItem(latest.id);
    play(latest?.kind==="mic"?"pickupMic":edible(latest)?"pickupFood":"pickupGift",true);
  }
  async function giveTo(item,to){
    if(!shareable(item)||item.id!==held?.id||game.busy||pairedRef.current)return;
    const mate=actors.get(to)?.point;
    if(!mate)return;
    markActivity?.();
    const result=await game.act("give",{item:item.id,to});
    if(result?.status!=="given")return;
    const from=avatarPosition.current,angle=Math.atan2(mate[1]-from[1],mate[0]-from[0]);
    actorHeading.current=angle;setFacing(angle);turnAvatar?.(angle);
    handPose("give",item);setSelectedItem(active=>active===item.id?"":active);setTransfer({from,to:mate,item,at:Date.now()});
    play("deliver",true);focusNext.current="scene";setFiestaPanel(current=>current?.kind==="bag"?null:current);
  }
  async function serveDish(style){
    if(game.busy||fiestaPanel?.kind!=="banquet")return;
    markActivity?.();
    const result=await game.act("serve",{drop:style});
    if(result?.status==="picked")equipPicked(result);
  }
  function waveSparkler(){
    if(inputBlocked.current||held?.kind!=="sparkler"||!handPose("sparkWave",held))return;
    markActivity?.();play("spark",true);
  }
  async function claimTicket(){
    if(game.busy||!fiestaPanel?.atStand||ticket)return;
    markActivity?.();
    const result=await game.act("claim_ticket");
    if(result?.status==="ticket_taken")play("pickupGift",true);
  }
  async function giveTicket(to){
    if(!ticket||game.busy)return;
    markActivity?.();
    const result=await game.act("give_ticket",{to});
    if(result?.status!=="ticket_given")return;
    handPose("ticketGive",{kind:"ticket",style:ticket});
    play("deliver",true);
    focusNext.current="scene";setFiestaPanel(null);
  }
  async function useFestival(){
    const p=fiestaPick;if(inputBlocked.current||!p||game.busy)return;
    markActivity?.();
    if(p.id==="host"){openFestivalPanel("host",{host:p.host});return;}
    if(p.id==="banquet"||p.id==="photo"||p.id==="discord"){openFestivalPanel(p.id);return;}
    if(p.id==="ticket"){openFestivalPanel("ticket",{atStand:true});return;}
    if((p.id==="mic"||p.id==="returnMic")&&!canPerform){game.inform("stage_staff");return;}
    if(p.id==="hit"){await swingStick(game.items.find(i=>i.id===p.item));return;}
    if(p.id==="needsStick"){
      game.inform(p.equip?"equip_stick":"needs_stick");return;
    }
    if(p.id==="returnMic"){
      const result=await game.act("return_mic");
      if(result?.status==="mic_returned"){
        if(held?.kind==="mic")setSelectedItem("");play("deliver",true);
      }
      return;
    }
    const result=await game.act(p.id,p);
    if(result?.status==="picked")equipPicked(result);
  }
  function playSolo(id){
    if(id==="sing"&&held?.kind!=="mic")return;
    if(pairedRef.current)void social.send("stop");
    const same=(id==="sit"||loopingEmote(id))&&soloState.current?.id===id;
    const chosen=same?null:{id,started:Date.now()};
    soloState.current=chosen;setSolo(chosen);
    setDuoPick(null);closeEmotes();play("tap",true);
  }
  function stopLoop(){
    if(!loopingEmote(soloState.current?.id))return;
    soloState.current=null;setSolo(null);region.current?.focus({preventScroll:true});play("tap",true);
  }
  function requestDuo(kind,target){
    closeCard();setDuoPick(null);setPairHint(0);clearMovement();
    void social.send("ask",{target,kind});
  }
  function targetPlayer(id){
    if(duoPick){requestDuo(duoPick,id);return;}
    clearMovement();setCard(id);
  }
  function gameKeys(e){
    if(menu||editorOpen||e.defaultPrevented||e.isComposing||e.nativeEvent?.isComposing)return;
    if(fiestaPanel){
      if(e.code==="Escape")e.preventDefault();
      return;
    }
    if(e.code==="Escape"&&!editing&&!chatOpen&&!wheel&&!card&&!duoPick&&loopingEmote(soloState.current?.id)){
      e.preventDefault();stopLoop();return;
    }
    const typing=e.target.closest?.("input, textarea, select, [contenteditable='true']");
    const key=normalizeKey(e.code);
    if(!touch&&chatOpen&&e.code==="Enter"&&e.target===chatTab.current){
      e.preventDefault();chatDrawer.current?.querySelector("input")?.focus();return;
    }
    if(!touch&&chatOpen&&key===bindings.chat&&(!typing||e.shiftKey)&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
      e.preventDefault();if(!e.repeat)toggleChat(false);return;
    }
    if(e.code==="Escape"&&(editing||chatOpen||duoPick)){
      e.preventDefault();
      if(editing)finishLayout(false);else if(chatOpen)toggleChat(false);else setDuoPick(null);
    }else if(!editing&&!card&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!typing){
      if(key===bindings.emotes){e.preventDefault();if(!e.repeat){if(wheel)closeEmotes();else openEmotes();}}
      if(key===bindings.chat&&!wheel){e.preventDefault();if(!e.repeat)toggleChat(!chatOpen);}
      if(key===bindings.inventory&&!wheel){e.preventDefault();if(!e.repeat)openFestivalPanel("bag");}
    }
  }
  function tabStart(e){
    skipChatClick.current=false;
    if(e.pointerType!=="touch"&&e.pointerType!=="pen")return;
    chatGesture.current={id:e.pointerId,x:e.clientX,y:e.clientY};
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }
  function tabEnd(e){
    const start=chatGesture.current;
    if(start?.id!==e.pointerId)return;
    chatGesture.current=null;
    const next=chatSwipeTarget(e.clientX-start.x,e.clientY-start.y);
    if(next===null)return;
    skipChatClick.current=true;
    toggleChat(next,"touch");
  }
  function tabClick(e){
    if(skipChatClick.current&&e.detail!==0){skipChatClick.current=false;return;}
    toggleChat(!chatOpen,touch&&e.detail!==0?"touch":"key");
  }
  const portal=roomDoor(room,anchor),exitDoor=cabinExit(room,anchor);
  const triggerKey=keyLabel(bindings.interact,ui.language);
  const emoteKey=keyLabel(bindings.emotes,ui.language);
  const cardPlayer=card&&crowd.find(p=>p.user_id===card);
  useEffect(()=>{if(card&&!cardPlayer){focusNext.current="scene";setCard(null);}},[card,cardPlayer]);
  const figures=crowd.map(player=>({key:player.user_id,point:actors.get(player.user_id).point,actorState:actors.get(player.user_id),player}));
  const [playerX,playerY]=localActor.point;
  const soloPose=emotePose(localActor.emote,localActor.started,now);
  const playerGround=surfaceUnder(room,localActor.point),localAir=aboveGround(room,localActor.point,localActor.jump)+danceLift(soloPose);
  const self=useMemo(()=>thirdPerson?localAvatarProjection([playerX,playerY],[cameraX,cameraY],sceneAngle,{eye,horizon,focal,plane},playerGround,sceneWidth,HEIGHT,localAir):null,
    [thirdPerson,playerX,playerY,cameraX,cameraY,sceneAngle,eye,horizon,focal,plane,playerGround,sceneWidth,localAir]);
  const scene=figures.map(obj=>({...obj,screen:project(obj.point,camera,sceneAngle,plane)??
    (duetView&&obj.actorState===duetMate&&Math.abs(duetPan.current.yaw)<.42?{center:localActor.link.pair.kind==="hug"?.50:localActor.link.side>0?.69:.31,depth:.64}:null)}))
    .filter((obj)=>obj.screen);
  if(self)scene.push({key:"local-avatar",self,screen:self,actorState:localActor,point:localActor.point});
  const hostSprites=hosts.map(host=>({key:`host-${host.id}`,host,screen:project(host.point,camera,sceneAngle,plane)}))
    .filter(({screen})=>screen&&screen.center>-.16&&screen.center<1.16);
  const depthScene=[...scene,...hostSprites].sort(byActorDepth);
  const me=players.find(player=>player.user_id===myId);
  const speech=chatReady?scene.flatMap(({key,point,actorState,player,screen,self})=>{
    const message=visibleIslandSpeech(self?me:player,clock);
    if(!message||screen.center<.025||screen.center>.975)return [];
    const scale=focal/screen.depth, ground=surfaceUnder(room,point),air=aboveGround(room,point,actorState?.jump)+danceLift(self?soloPose:emotePose(actorState?.emote,actorState?.started,now));
    const head=self?self.feet/HEIGHT-self.height:(horizon+scale*(1+eye-ground-air)-Math.min(HEIGHT*2.7,scale*1.43)*.775)/HEIGHT-.034;
    return [<RoomSpeech key={key} message={message} x={screen.center} head={head}/>];
  }):null;
  const kisses=scene.flatMap(({key,actorState,point,screen,self})=>{
    if(actorState?.emote!=="kiss")return [];
    const pose=emotePose("kiss",actorState.started,now);
    if(!pose||pose.progress<.35||pose.progress>.86)return [];
    const t=(pose.progress-.35)/.51,unit=focal/screen.depth, floor=surfaceUnder(room,point)+aboveGround(room,point,actorState?.jump);
    const y=self?self.feet-HEIGHT*self.height*.82:horizon+unit*(1+eye-floor)-Math.min(HEIGHT*2.7,unit*1.43)*.63;
    const side=Math.sin(actorState.heading-sceneAngle)||.4;
    return [<span key={key} className={styles.kissHeart} aria-hidden="true"
      style={{left:`${screen.center*100+side*t*7}%`,top:`${y/HEIGHT*100-8*t}%`,opacity:1-t*.75}}>♥</span>];
  });
  const crumbs=scene.flatMap(({key,actorState,point,screen,self})=>{
    if(actorState?.emote!=="eat"||drinkable(self?shownHeld:actorState.held))return [];
    const p=emotePose("eat",actorState.started,now)?.progress??0;
    if(p<.30||p>.75)return [];
    const scale=focal/screen.depth,g=surfaceUnder(room,point)+aboveGround(room,point,actorState?.jump);
    const mouth=self?self.feet-HEIGHT*self.height*.79:horizon+scale*(1+eye-g)-Math.min(HEIGHT*2.7,scale*1.43)*.62;
    return [<i key={key} className={fiesta.crumb} aria-hidden="true" style={{left:`${screen.center*100+1.1*p}%`,top:`${mouth/HEIGHT*100-4*(p-.3)}%`,opacity:1-1.6*(p-.3)}}/>];
  });
  const firstDuet=localActor.duet?{...localActor.duet,walking:localActor.walking}:null;
  const firstPartner=firstDuet&&actors.get(firstDuet.member);
  const localEmote=firstDuet??soloPose;
  const showTicket=cleanTicket(ticket??(solo?.id==="ticketGive"&&now-solo.started<610?solo.item?.style:null));
  const stopping=loopingEmote(localEmote?.id),singing=localEmote?.id==="sing";
  const busyHands=game.busy||["pinata","eat","give","receive","sparkWave","ticketGive"].includes(localEmote?.id)||Boolean(localActor.link);
  const handoffPhase=transfer?(now-transfer.at-332)/530:-1;
  const handoffPoint=handoffPhase>=0&&handoffPhase<1?transfer.from.map((n,i)=>n+(transfer.to[i]-n)*handoffPhase):null;
  const handoff=handoffPoint&&project(handoffPoint,camera,sceneAngle,plane);
  const handoffY=handoff&&(horizon-focal*(surfaceUnder(room,handoffPoint)+.63+.20*Math.sin(Math.PI*handoffPhase)-eye-1)/handoff.depth)/HEIGHT;
  const chatKey=keyLabel(bindings.chat,ui.language);
  const countLabel=t("Personas conectadas en esta sala: ","People connected in this room: ")+`${players.length}/${ROOM_CAPACITY}`;
  const bagKey=keyLabel(bindings.inventory,ui.language);
  const pinataScreen=fiestaPick?.id==="hit"&&!available.broken?project(PINATA,camera,sceneAngle,plane):null;
  const target=fiestaPick&&project(fiestaPick.p,camera,sceneAngle,plane);
  const targetY=target&&(horizon-(fiestaPick.z-1-eye)*focal/target.depth)/HEIGHT;
  const prompt=target&&target.center>.035&&target.center<.965&&targetY>.055&&targetY<.99?
    {left:`${Math.min(.91,Math.max(.09,target.center))*100}%`,top:`${Math.max(.10,targetY)*100}%`}:null;
  const receivers=crowd.flatMap(p=>{
    const mate=actors.get(p.user_id)?.point;
    return mate&&Math.hypot(mate[0]-anchor[0],mate[1]-anchor[1])<=1.69?[p]:[];
  });
  const ticketReceivers=receivers.filter(p=>!cleanTicket(p.ticket_number));
  const chatLabel=chatOpen?t("Cerrar chat de la sala","Close room chat"):t("Abrir chat de la sala","Open room chat");
  const endLook=e=>{if(pointer.current?.id===e.pointerId&&(e.type!=="lostpointercapture"||e.target===e.currentTarget))pointer.current=null;};
  return <div className={styles.roomGameUI}>
    <div className={styles.roomStage}>
    <div ref={roomViewport} className={styles.perspective} data-touch={touch||editing||undefined} onKeyDown={gameKeys}>
      <div ref={region} className={styles.gameWorld} tabIndex={0} role="region" inert={blocked||undefined}
      aria-label={thirdPerson?t("Sala 2.5D en tercera persona","Third-person 2.5D room"):t("Sala 2.5D en primera persona","First-person 2.5D room")}
      aria-describedby={helpId}
      onKeyDown={(e)=>{
        if(blocked||e.ctrlKey||e.metaKey||e.altKey||e.target!==e.currentTarget)return;
        const k=normalizeKey(e.code),action=Object.keys(bindings).find((id)=>bindings[id]===k);
        if(!action||action==="chat"||action==="emotes"||action==="inventory")return;
        e.preventDefault();
        if(action==="run")heldModes.current.add(action);
        else if(action==="crouch"&&!e.repeat)touchAction("crouch");
        else if(action==="jump"&&!e.repeat)startJump();
        else if(action==="interact"&&!e.repeat)touchAction("interact");
        else if(action==="lookUp"||action==="lookDown")look(action==="lookUp"?.08:-.08);
        else if(Object.hasOwn(movementDirs,action)&&!e.repeat){pressed.current.set(k,movementDirs[action]);nudge.current={direction:movementDirs[action],until:performance.now()+95};}
        else if(action==="turnLeft"||action==="turnRight")turn(action==="turnLeft"?-.15:.15);
      }}
      onKeyUp={(e)=>{const k=normalizeKey(e.code);pressed.current.delete(k);if(k===bindings.run)heldModes.current.delete("run");}}
      onBlur={()=>{pressed.current.clear();heldModes.current.clear();nudge.current=null;}}
      onPointerDown={(e)=>{
        const button=e.target.closest?.("button"),peer=button?.hasAttribute("data-peer-avatar");
        if(blocked||pointer.current||(e.pointerType==="mouse"&&e.button!==0)||button&&!peer)return;
        suppressAvatarClick.current=false;setCountHelp(false);
        pointer.current={id:e.pointerId,x:e.clientX,y:e.clientY,peer,pending:Boolean(peer),threshold:e.pointerType==="touch"?10:5};
        if(!peer){region.current?.focus({preventScroll:true});e.currentTarget.setPointerCapture?.(e.pointerId);}
      }} onPointerMove={(e)=>{
        const last=pointer.current;
        if(!blocked&&last?.id===e.pointerId){
          if(last.pending){
            if(Math.hypot(e.clientX-last.x,e.clientY-last.y)<last.threshold)return;
            suppressAvatarClick.current=true;last.pending=false;
            region.current?.focus({preventScroll:true});e.currentTarget.setPointerCapture?.(e.pointerId);
          }
          turn((e.clientX-last.x)*.007);look((last.y-e.clientY)*.005);
          last.x=e.clientX;last.y=e.clientY;
        }
      }} onPointerUp={endLook} onPointerCancel={endLook} onLostPointerCapture={endLook}>
      <canvas ref={canvas} width={renderWidth} height={renderHeight} aria-hidden="true"/>
      {depthScene.map(({key,point,player,actorState,screen,self,host})=>{
        const mask=`${clipId}-${key}`;
        if(host){
          const unit=focal/screen.depth,base=Math.min(HEIGHT*2.45,unit*1.43),floor=horizon+unit*(1+eye);
          const yaw=host.heading-Math.atan2(cameraY-host.point[1],cameraX-host.point[0]);
          return <SceneActor key={key} id={mask} sprite={{...screen,feet:floor,floor,height:base*.775/HEIGHT,width:base*.62/sceneWidth}}>
            <KnightAvatar look={host.look} yaw={yaw} grounded clear={!touch&&screen.depth>2.75} walking={host.walking} talking={host.talking} stepFrame={host.gait}/>
          </SceneActor>;
        }
        const partner=actorState?.duet&&actors.get(actorState.duet.member);
        const emote=partner?{...actorState.duet,goals:duetArmGoals(actorState,partner,camera,sceneAngle,framing,sceneWidth,HEIGHT,room)}:
          actorState&&emotePose(actorState.emote,actorState.started,now);
        if(self)return <SceneActor key={key} id={mask} sprite={self} local labels={sleepy.has(myId)&&<span className={styles.idleZzz} aria-label={t("Inactivo","Away")}>Zzz</span>}>
            <KnightAvatar look={avatar} yaw={Math.PI+localActor.heading-sceneAngle} grounded fixedFloor={Boolean(partner)}
              walking={localActor.walking&&localAir<.024} running={localActor.running} crouch={localActor.crouch}
              airborne={localAir>.024} stepFrame={localActor.gait} emote={emote} held={shownHeld} ticket={showTicket}
              talking={singing&&Math.floor((emote?.elapsed??0)/96)%3!==2||emote?.id==="eat"&&emote.progress>.29&&emote.progress<.78}/>
        </SceneActor>;
        const unit=focal/screen.depth;
        const ground=surfaceUnder(room,point),air=aboveGround(room,point,actorState?.jump)+danceLift(emote);
        const look=player?.look??playestevLook;
        const base=Math.min(HEIGHT*(duetView&&duetMate===actorState?1.48:2.45),unit*1.43);
        const width=base*.62,height=base*.775;
        const floor=Math.min(HEIGHT*3,horizon+unit*(1+eye-ground));
        const feet=floor-unit*air;
        const sprite={...screen,feet,floor,height:height/HEIGHT,width:width/sceneWidth};
        const facing=partner?Math.PI+actorState.heading-sceneAngle:actorState.heading-Math.atan2(camera[1]-point[1],camera[0]-point[0]);
        const yaw=sampledRoom&&!partner?Math.round(facing*26)/26:facing;
        return <SceneActor key={key} id={mask} sprite={sprite} labels={<><span className={styles.name}>{player.nickname}</span>
            {sleepy.has(player.user_id)&&<span className={styles.idleZzz} aria-label={t("Inactivo","Away")}>Zzz</span>}</>}>
            <button type="button" className={styles.avatarTarget} data-peer-avatar="" onClick={e=>{if(e.detail!==0&&suppressAvatarClick.current)return;targetPlayer(player.user_id);}}
              aria-label={t(duoPick?"Invitar a ":"Ver la tarjeta de ",duoPick?"Invite ":"View player card for ")+player.nickname}>
              <KnightAvatar look={look} yaw={yaw} grounded clear={!touch&&!sampledRoom&&crowd.length<=10&&screen.depth>2.75} fixedFloor={Boolean(partner)} walking={actorState.walking} running={actorState.running} crouch={actorState.crouch}
                airborne={air>.024} talking={emote?.id==="sing"&&Math.floor(emote.elapsed/96)%3!==2||emote?.id==="eat"&&emote.progress>.29&&emote.progress<.78||chatReady&&Boolean(player.message)&&clock-Date.parse(player.message_at)<3500}
                stepFrame={actorState.gait} emote={emote} held={actorState.held} ticket={cleanTicket(player.ticket_number)}/>
            </button>
        </SceneActor>;
      })}
      {speech}
      {kisses}
      {crumbs}
      {handoff&&handoff.center>.035&&handoff.center<.965&&handoffY>.04&&handoffY<.96&&<div className={fiesta.giftTransfer} aria-hidden="true"
        style={{left:`${handoff.center*100}%`,top:`${handoffY*100}%`,opacity:Math.min(1,(1-handoffPhase)*6),width:`${Math.max(46,Math.min(117,470/handoff.depth))}px`}}>
        <FiestaItem item={transfer.item} size={94} angle={handoffPhase}/></div>}
      {pinataScreen&&pinataScreen.center>.04&&pinataScreen.center<.96&&<div className={fiesta.gauge} role="meter"
        aria-label={t("Resistencia de la piñata","Piñata strength")} aria-valuemin={0} aria-valuemax={PINATA_HITS} aria-valuenow={PINATA_HITS-available.hits}
        style={{left:pinataScreen.center*100+"%",top:Math.max(9,100*(horizon-(PINATA_TOP+.09-1-eye)*focal/pinataScreen.depth)/HEIGHT)+"%"}}>
        <span style={{width:(1-available.hits/PINATA_HITS)*100+"%"}}/></div>}
      {!thirdPerson&&<FirstPersonHands walking={localActor.walking} avatar={avatar} emote={localEmote} partner={firstPartner?.look} held={shownHeld} ticket={showTicket}
        reduced={reducedMotion} laughLabel={t("¡Ja, ja!","Ha ha!")} />}
      {!thirdPerson&&sleepy.has(myId)&&<div className={styles.firstIdle} role="status">Zzz · {t("Inactivo","Away")}</div>}
      {portal&&(touch?<p className={styles.roomPortalHint} role="status">{changing?t("Abriendo…","Opening…"):
        room==="stage"?t("Usar: volver a la cabaña","Use: return to the cabin"):t("Usar: subir al salón","Use: go up to the hall")}</p>:
        <button type="button" className={styles.roomPortal} disabled={changing} onClick={changeRoom}>
        {changing?t("Abriendo…","Opening…"):`${room==="stage"?t("Volver a la cabaña","Return to the cabin"):t("Subir al salón","Go up to the hall")} · ${triggerKey}`}
      </button>)}
      {exitDoor&&!blocked&&(touch?<p className={styles.roomPortalHint}>{t("Usar: salir a la entrada","Use: leave the cabin")}</p>:
        <button type="button" className={styles.roomPortal} onClick={()=>void onReturnHome?.()}>{t("Salir a la entrada","Leave the cabin")} · {triggerKey}</button>)}
      {!portal&&!exitDoor&&prompt&&!blocked&&(touch?<p className={fiesta.action} style={prompt}>{fiestaActionLabel(fiestaPick,t)}</p>:
        <button type="button" className={fiesta.action} style={prompt} disabled={game.busy} onClick={()=>{region.current?.focus({preventScroll:true});void useFestival();}}>{fiestaActionLabel(fiestaPick,t)} · {triggerKey}</button>)}
      {room==="stage"&&!canPerform&&!blocked&&anchor[1]<3.21&&anchor[1]>=2.78&&Math.abs(anchor[0]-7)<2.09&&
        <p className={fiesta.toast} role="status">{t("Escenario reservado al creador y administradores.","Stage reserved for the creator and administrators.")}</p>}
      </div>
      <p id={helpId} className={styles.visuallyHidden}>
        {touch?t("Usa el pad para moverte y arrastra la escena para girar la cámara.","Use the stick to move and drag the room to turn the camera."):
          t("Puedes cambiar las teclas en Ajustes. Chat: ","Change your keys in Settings. Chat: ")+chatKey+" · "+t("Gestos: ","Gestures: ")+emoteKey}
      </p>
      {!blocked&&(held||stopping||ticket)&&<div className={fiesta.quick} aria-label={t("Acciones del personaje","Character actions")}>
        {held?.kind==="stick"&&<button type="button" disabled={busyHands} onClick={()=>{region.current?.focus({preventScroll:true});void swingStick(held);}}>{t("Pegar","Swing")}</button>}
        {edible(held)&&<button type="button" data-eat="true" disabled={busyHands} onClick={()=>{region.current?.focus({preventScroll:true});void consumeHeld(held);}}>{drinkable(held)?t("Beber","Drink"):t("Comer","Eat")} · {held.bites}/3</button>}
        {shareable(held)&&<button type="button" disabled={busyHands} onClick={()=>openFestivalPanel("bag",{startGiving:true})}>{t("Dar","Give")}</button>}
        {held?.kind==="sparkler"&&<button type="button" disabled={busyHands} onClick={waveSparkler}>{t("Agitar bengala","Wave sparkler")}</button>}
        {held?.kind==="mic"&&!singing&&<button type="button" disabled={busyHands} onClick={()=>playSolo("sing")}>{t("Cantar","Sing")}</button>}
        {stopping&&<button type="button" onClick={stopLoop}>{singing?t("Dejar de cantar","Stop singing"):t("Detener baile","Stop dancing")}</button>}
        {ticket&&<button type="button" onClick={()=>openFestivalPanel("ticket")}>{t("Boleto","Ticket")} {ticketSerial(ticket)}</button>}
      </div>}
      {!fiestaPanel&&!blocked&&fiestaNote(game.status,t)&&<p className={fiesta.toast} role="status">{fiestaNote(game.status,t)}</p>}
      {!editing&&<>
        <div className={styles.gameHud} inert={menu||editorOpen||wheel||Boolean(card)||Boolean(fiestaPanel)||undefined}>
          <div className={styles.hudPrimary}>
            <button className={styles.hudGear} type="button" aria-expanded={menu} aria-controls={menu?menuId:undefined}
              aria-label={t("Ajustes","Settings")} title={t("Ajustes","Settings")} onClick={()=>toggleSettings(true)}><HudIcon name="gear"/></button>
          </div>
          <div className={styles.presenceWrap}>
            <button className={styles.hudPresence} type="button" aria-label={countLabel} title={countLabel}
              aria-expanded={countHelp} aria-controls={countId} onClick={()=>setCountHelp(v=>!v)}>
              <HudIcon name="person"/><span aria-hidden="true">{players.length}/{ROOM_CAPACITY}</span>
            </button>
            <span id={countId} className={styles.presenceHelp} hidden={!countHelp}>
              {countLabel}{!connected&&<small>{t("Reconectando…","Reconnecting…")}</small>}
            </span>
          </div>
          {touch&&<button type="button" className={styles.hudGear} aria-label={t("Gestos y bailes","Gestures and dances")} onClick={openEmotes}>☺</button>}
          <button type="button" className={`${styles.hudGear} ${fiesta.bagButton}`} aria-label={t("Mochila","Backpack")}
            title={`${t("Mochila","Backpack")} · ${bagKey}`} onClick={()=>openFestivalPanel("bag")}>
            <BackpackIcon/>{!touch&&<kbd>{bagKey}</kbd>}{game.items.length>0&&<span>{game.items.length}</span>}
          </button>
        </div>
        {onEditAvatar&&<button ref={avatarButton} type="button" className={styles.hudEditAvatar} inert={menu||editorOpen||wheel||Boolean(card)||undefined}
          aria-label={t("Editar personaje","Edit character")} title={t("Editar personaje","Edit character")} onClick={()=>{
            clearMovement();focusNext.current="avatar";onEditAvatar();
          }}><HudIcon name="hanger"/></button>}
        <button ref={chatTab} type="button" className={styles.chatTab} aria-expanded={chatOpen} aria-controls={chatId}
          inert={menu||editorOpen||wheel||Boolean(card)||undefined} aria-label={chatLabel} title={touch?chatLabel:`${chatLabel} (${chatKey})`}
          onPointerDown={tabStart} onPointerUp={tabEnd} onPointerCancel={()=>{chatGesture.current=null;}}
          onLostPointerCapture={()=>{chatGesture.current=null;}} onClick={tabClick}>
          <HudIcon name="chat"/><span>Chat</span><span aria-hidden="true">{chatOpen?"›":"‹"}</span>
        </button>
      </>}
      {(editing||touch&&!blocked)&&<IslandTouchHUD key={orientation+editing} t={t} orientation={orientation} editing={editing}
        layout={(draftLayout??ui.touchLayout)[orientation]} onMove={moveControl} onStick={pushStick}
        running={touchRun&&!touchCrouch} crouching={touchCrouch} canInteract={Boolean((portal||exitDoor||fiestaPick||held?.kind==="stick"||held?.kind==="sparkler")&&!changing&&!game.busy&&(!localActor.link||localActor.link.lead))} onAction={touchAction}/>}
      {editing&&<div className={styles.touchEditor}>
        <span>{t("Arrastra para acomodar","Drag to arrange")} · {orientation==="landscape"?t("Horizontal","Landscape"):t("Vertical","Portrait")}</span>
        <label className={styles.padRange}><span>{t("Tamaño del pad","Pad size")} · {Math.round(draftLayout[orientation].padScale*100)}%</span>
          <input type="range" min="65" max="150" step="5" value={Math.round(draftLayout[orientation].padScale*100)} onChange={e=>scalePad(Number(e.currentTarget.value))}/></label>
        <div>
          <button type="button" onClick={()=>setDraftLayout(old=>({...old,[orientation]:defaultTouchLayout[orientation]}))}>{t("Restablecer","Reset")}</button>
          <button type="button" onClick={()=>finishLayout(false)}>{t("Cancelar","Cancel")}</button>
          <button type="button" ref={editDone} onClick={()=>finishLayout(true)}>{t("Guardar","Save")}</button>
        </div>
      </div>}
      {chatOpen&&!editorOpen&&!menu&&!wheel&&!card&&<button className={styles.dismissMobileChat} type="button" tabIndex={-1}
        aria-label={t("Pulsa fuera para cerrar el chat","Click outside to close chat")} onClick={()=>toggleChat(false,touch?"touch":"key")}/>}
      <section ref={chatDrawer} id={chatId} className={styles.chatDrawer} aria-label={t("Chat de la sala","Room chat")}
        data-open={chatOpen||undefined} aria-hidden={!chatOpen||menu||editing||editorOpen||wheel||Boolean(card)} inert={!chatOpen||menu||editing||editorOpen||wheel||Boolean(card)||undefined}>
        <header className={styles.chatHeading}>
          <h2>{t("Chat de la sala","Room chat")}</h2>
          {!touch&&<kbd title={t("Tecla del chat","Chat key")}>{chatKey}</kbd>}
        </header>
        {chatPanel}
      </section>
      {!menu&&!editing&&!editorOpen&&!card&&!wheel&&!fiestaPanel&&<DuetBanner t={t} social={social} myId={myId} selection={duoPick} clock={now} needRoom={pairHint>now}
        onClear={()=>setDuoPick(null)} onStop={()=>{clearMovement();void social.send("stop");}} onInvite={(offer,accept)=>{setPairHint(0);void social.send(accept?"accept":"decline",{id:offer.id});}}/>}
      {wheel&&<EmoteWheel t={t} look={avatar} touch={touch} keyName={emoteKey} page={ui.wheelPage} onPage={wheelPage=>updateUI({wheelPage})}
        onClose={closeEmotes} onSolo={playSolo} onPair={kind=>{setDuoPick(kind);closeEmotes();}}/>}
      {cardPlayer&&supabase&&<PlayerCard key={cardPlayer.user_id} t={t} player={cardPlayer} supabase={supabase} onClose={closeCard} onPair={social.available?requestDuo:undefined}/>}
      {fiestaPanel?.kind==="bag"&&<FiestaBag game={game} selected={selectedItem} choose={setSelectedItem} receivers={receivers} startGiving={fiestaPanel.startGiving} eat={consumeHeld} give={giveTo} close={closeFestivalPanel} t={t}/>}
      {fiestaPanel?.kind==="host"&&<FiestaHost host={fiestaPanel.host} english={ui.language==="en"} close={closeFestivalPanel} t={t}/>}
      {fiestaPanel?.kind==="banquet"&&<FiestaMenu game={game} serve={serveDish} close={closeFestivalPanel} t={t}/>}
      {fiestaPanel?.kind==="photo"&&<FiestaPhotoBooth supabase={supabase} visit={fiestaVisit} flush={flushFiestaMove} avatar={avatar} close={closeFestivalPanel} t={t} play={play} language={ui.language}/>}
      {fiestaPanel?.kind==="discord"&&<DiscordNotice close={closeFestivalPanel} t={t} touch={touch}/>}
      {fiestaPanel?.kind==="ticket"&&<PosadaTicket game={game} ticket={ticket} atStand={fiestaPanel.atStand} close={closeFestivalPanel} t={t}
        receivers={ticketReceivers} onClaim={claimTicket} onGive={giveTicket}/>}
      {notice&&!editing&&<p className={styles.playNotice} role="alert">{notice}</p>}
      {menu&&<IslandSettings id={menuId} settings={{...settings,setMode:chooseCamera}} screen={screen} discord={discord} initialPane={ui.settingsPage} onPane={settingsPage=>updateUI({settingsPage})}
        onEditTouch={touch?beginLayout:undefined} orientation={orientation} onClose={()=>toggleSettings(false)}
        onReturnHome={onReturnHome} stageOrganizer={game.stageRole==="creator"?{players:crowd,supabase,visit:fiestaVisit}:null}/>}
    </div>
    </div>
  </div>;
}
