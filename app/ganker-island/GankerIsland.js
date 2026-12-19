"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { roomWalkable } from "./perspective.mjs";
import AvatarEditor from "./AvatarEditor";
import IslandStart from "./IslandStart";
import PosadaWelcome from "./PosadaWelcome";
import RoomChat from "./RoomChat";
import { wardrobeForRoom } from "./wardrobe.mjs";
import useIslandWardrobe from "./useIslandWardrobe";
import { bindingsKey,cameraKey,cleanIslandUI,defaultControls,defaultIslandUI,islandText,readIslandSettings,uiSettingsKey } from "./islandSettings.mjs";
import { cameraMode } from "./islandMotion.mjs";
import PerspectiveRoom from "./PerspectiveRoom";
import useIslandAudio from "./useIslandAudio";
import useIslandDisplay from "./useIslandDisplay";
import useLobbyMusic from "./useLobbyMusic";
import useIslandDuets from "./useIslandDuets";
import { packIslandMotion,readDuetSignal } from "./islandEmotes.mjs";
import {EXIT_AFTER,idleStage,LEGACY_TIMEOUT,mergeRoster,missingIslandRPC,playerInRoom,playerIdle,ROOM_CAPACITY,ROOM_HEARTBEAT,roomFull,useRoomSnapshots} from "./islandPresence.mjs";
import {clearGameLease,gameLeaveFinished,getIslandBrowser,islandStorage,keepaliveGameLeave,recoverClosedGame,trackGameWindow,updateGameLease} from "./islandSession.mjs";
import { appendIslandChat,chatMessageKey,chatWait,cleanChatColor } from "./islandChat.mjs";
import { islandThemeVars } from "./islandTheme.mjs";
import { timberHeight } from "./venuePlans.mjs";
import styles from "./island.module.css";

const CABIN_ENTRANCE = [7, 7];
const MOTION_MS=132;
const publicLook=(look,facing,color)=>({...wardrobeForRoom(look,facing,23),cn:cleanChatColor(color)});

async function queryWithin(query,ms=5600){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),ms);
  try{return await query.abortSignal(controller.signal);}
  finally{clearTimeout(timer);}
}

function GameAvatarEditor({t,...props}){
  const dialog=useRef(null);
  useEffect(()=>{dialog.current?.querySelector("button")?.focus({preventScroll:true});},[]);
  return <div className={styles.avatarGameOverlay} ref={dialog} role="dialog" aria-modal="true" aria-label={t("Editar personaje en la sala","Edit your character in the room")}
    onKeyDown={event=>{
      if(event.key!=="Tab")return;
      const nodes=[...event.currentTarget.querySelectorAll("button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href]")]
        .filter(node=>node.offsetParent!==null);
      if(!nodes.length)return;
      const first=nodes[0],last=nodes.at(-1);
      if(event.shiftKey&&event.target===first||!event.shiftKey&&event.target===last){
        event.preventDefault();(event.shiftKey?last:first).focus();
      }
    }}>
    <AvatarEditor {...props}/>
  </div>;
}

export default function GankerIsland({playWindow=false}) {
  const [supabase] = useState(() => createClient());
  const [account, setAccount] = useState(undefined);
  const [mobile,setMobile]=useState(false),[inlinePlay,setInlinePlay]=useState(false);
  const mobileDisplayStarted=useRef(false);
  const [entered, setEntered] = useState(false);
  const [joining, setJoining] = useState(false);
  const pendingEntry=useRef(null),joinKey=useRef(null),browserKey=useRef(null);
  const gameWindowLock=useRef(null),closeSession=useRef(null);
  const [editing,setEditing]=useState(false);
  const [room, setRoom] = useState("cabin");
  const [hand,setHand]=useState({owner:null,item:""});
  const [changing, setChanging] = useState(false);
  const switching = useRef(false);
  const [peers, setPeers] = useState({});
  const [sampledRoom,setSampledRoom]=useState(false);
  const [position, setPosition] = useState(CABIN_ENTRANCE);
  const [draft, setDraft] = useState("");
  const [chat, setChat] = useState([]);
  const [chatOpen,setChatOpen]=useState(false);
  const [chatAvailability,setChatAvailability]=useState("loading"),chatServer=useRef(false);
  const [chatFeedback,setChatFeedback]=useState(null),[mutedUntil,setMutedUntil]=useState(0);
  const [sending,setSending]=useState(false),pendingSend=useRef(null);
  const leaving=useRef(false);
  const visit=useRef(null),lastInput=useRef(null),offset=useRef(0),wakeHeartbeat=useRef(null),goHome=useRef(null);
  const fiestaMove=useRef(null);
  const flushFiestaMove=useCallback(()=>fiestaMove.current?.(),[]);
  const [exitReason,setExitReason]=useState("");
  const [issue, setIssue] = useState("");
  const [connected, setConnected] = useState(false);
  const [clock, setClock] = useState(0);
  const pos = useRef(CABIN_ENTRANCE);
  const motion=useRef(packIslandMotion(CABIN_ENTRANCE.map(v=>v+.5)));
  const dirty = useRef(false);
  const facing=useRef(270);
  const myId = account?.id;
  const selectedItem=hand.owner===myId?hand.item:"";
  const setSelectedItem=useCallback(item=>setHand(old=>({owner:myId,item:typeof item==="function"?item(old.owner===myId?old.item:""):item})),[myId]);
  useEffect(()=>{if(!entered)setHand(old=>old.item?{owner:null,item:""}:old);},[entered]);
  const playingRoute=playWindow||inlinePlay;
  const showPosada=playingRoute&&Boolean(myId)&&!entered;
  const {avatar,avatarKey,avatarLive,save:storeAvatar,syncStatus,waitForWardrobe}=useIslandWardrobe(supabase,myId);
  const discord = process.env.NEXT_PUBLIC_GANKER_ISLAND_DISCORD_URL;
  const [ui,setUI]=useState(defaultIslandUI);
  const currentUI=useRef(defaultIslandUI);
  const [mode,setMode]=useState("third");
  const [bindings,setBindings]=useState(defaultControls);
  const {play,greet}=useIslandAudio(ui);
  const {surface,display,toggleDisplay,enterDisplay,exitDisplay,toggleLandscape,rotation}=useIslandDisplay();
  const t=islandText(ui.language);
  const releaseGame=useCallback(async(currentVisit,ms=2400)=>{
    const {data,error}=await queryWithin(supabase.rpc("ganker_island_visit",{p_action:"leave",p_visit:currentVisit}),ms);
    if(error)throw error;
    return data?.status;
  },[supabase]);
  const releaseGameInBackground=useCallback(currentVisit=>{
    const session=closeSession.current;
    return keepaliveGameLeave({
      url:process.env.NEXT_PUBLIC_SUPABASE_URL,
      key:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      token:session?.id===myId?session.token:null,
      visit:currentVisit,
    });
  },[myId]);
  const updateClock=useCallback((serverAt,began)=>{
    const at=Date.parse(serverAt),end=Date.now();
    if(Number.isFinite(at)&&end-began<3800)offset.current=at-(began+end)/2;
  },[]);
  const markActivity=useCallback(()=>{
    if(!visit.current||leaving.current)return;
    const now=Date.now(),before=lastInput.current;
    if(idleStage(before,now)==="expired"){void goHome.current?.("inactive");return;}
    if(now-before>800){lastInput.current=now;if(now-before>8000)wakeHeartbeat.current?.();}
  },[]);

  useEffect(()=>{
    if(playWindow)return;
    const url=new URL(window.location.href);
    if(url.searchParams.get("inactividad")==="1")setExitReason("inactive");
    else if(url.searchParams.get("otra_partida")==="1")setExitReason("other");
    else if(url.searchParams.get("sala_llena")==="1")setExitReason("full");
    else return;
    url.searchParams.delete("inactividad");url.searchParams.delete("otra_partida");url.searchParams.delete("sala_llena");
    window.history.replaceState(window.history.state,"",url.pathname+url.search+url.hash);
  },[playWindow]);

  useEffect(()=>{
    const query=window.matchMedia("(pointer: coarse)");
    const check=()=>setMobile(query.matches);
    check();query.addEventListener?.("change",check);
    return ()=>query.removeEventListener?.("change",check);
  },[]);
  useEffect(()=>{
    if(playWindow&&mobile&&!mobileDisplayStarted.current){
      mobileDisplayStarted.current=true;
      void enterDisplay(true);
    }
  },[playWindow,mobile,enterDisplay]);

  useEffect(()=>{
    let storage;
    try{storage=window.localStorage;}catch{}
    const read=()=>{
      const saved=readIslandSettings(storage,myId);
      if(saved.ui.chatColor!==currentUI.current.chatColor)dirty.current=true;
      currentUI.current=saved.ui;
      setUI(saved.ui);setMode(saved.camera);setBindings(saved.bindings);
    };
    const sync=(event)=>{
      if(event.storageArea===storage&&[null,uiSettingsKey,cameraKey(myId),bindingsKey(myId)].includes(event.key))read();
    };
    read();
    window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[myId]);
  const updateUI=useCallback((patch)=>{
    const previous=currentUI.current;
    const next=cleanIslandUI({...previous,...(typeof patch==="function"?patch(previous):patch)});
    if(next.chatColor!==previous.chatColor)dirty.current=true;
    currentUI.current=next;
    setUI(next);
    try{localStorage.setItem(uiSettingsKey,JSON.stringify(next));}catch{}
  },[]);
  const music=useLobbyMusic(ui,updateUI,showPosada||(!playingRoute&&!editing));
  const social=useIslandDuets(supabase,myId,room,entered,sampledRoom);
  const settings={ui,mode,bindings,play,updateUI,setMode(value){
    const next=cameraMode(value);
    setMode(next);
    try{localStorage.setItem(cameraKey(myId),next);}catch{}
  },setBindings(next){
    setBindings(next);
    try{localStorage.setItem(bindingsKey(myId),JSON.stringify(next));}catch{}
  }};

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => { if (active) setAccount(data?.user ?? null); })
      .catch(()=>{if(active)setAccount(null);});
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      // Keep the current user's session in memory for the last authenticated
      // request. Do not wait for an async auth lookup once the window closes.
      closeSession.current=session?.user?.id&&session.access_token?{id:session.user.id,token:session.access_token}:null;
      if (event === "SIGNED_OUT" || event === "SIGNED_IN" || event === "USER_UPDATED") setAccount(session?.user ?? null);
    });
    return () => { active = false; closeSession.current=null; data.subscription.unsubscribe(); };
  }, [supabase]);
  useEffect(()=>{
    if(playingRoute)return;
    let active=true;
    const verify=()=>{void supabase.auth.getUser().then(({data,error})=>{
      if(active&&(!error||error.name==="AuthSessionMissingError"))setAccount(data?.user??null);
    }).catch(()=>{});};
    window.addEventListener("focus",verify);
    return ()=>{active=false;window.removeEventListener("focus",verify);};
  },[playingRoute,supabase]);

  useEffect(() => {
    pendingEntry.current=null;
    gameWindowLock.current?.();gameWindowLock.current=null;
    joinKey.current=null;
    visit.current=null;lastInput.current=null;
    setJoining(false);
    setEntered(false);
    setEditing(false);
    setIssue("");
    setChat([]);
    setChatOpen(false);
    setDraft("");
    setPeers({});
    setSending(false);pendingSend.current=null;
    chatServer.current=false;setChatAvailability("loading");
    setChatFeedback(null);setMutedUntil(0);
  }, [myId]);
  useEffect(()=>()=>{gameWindowLock.current?.();gameWindowLock.current=null;},[]);
  useEffect(()=>{if(entered)dirty.current=true;},[entered,avatar]);
  function saveAvatar(next){
    storeAvatar(next);
    if(entered)dirty.current=true;
    setEditing(false);
  }

  useEffect(() => {
    const currentVisit=visit.current;
    if (!entered || !myId || !currentVisit) return;
    let active=true,busy=false,pulsing=false,reading=false,live=false,firstStatus=true,beat=0,lastPoll=0,sentLook="",fails=0,updateFrame=0;
    let channel=null,sampled=false,connectedAt=0,lastMotion=0,lastAction="",ticketColumn=true;
    setSampledRoom(false);
    setConnected(false);
    const receipts=new Map(),queued=new Map();
    const duetCues=new Set(),chatCues=new Map();
    const socketReady=(status)=>status==="SUBSCRIBED";
    const addRows = (rows,asOf=null) => {
      if (!active) return;
      const valid = rows.filter(row=>row.room===room&&roomWalkable([row.x,row.y],row.room));
      setPeers(prev=>mergeRoster(prev,valid,receipts,asOf));
      let newDuetCue=false;
      for(const row of valid){
        const cue=readDuetSignal(row.motion?.[6]);
        if(!cue||duetCues.has(`${cue.id}:${cue.released}`))continue;
        if(duetCues.size>=100)duetCues.clear();duetCues.add(`${cue.id}:${cue.released}`);
        newDuetCue=true;
      }
      if(newDuetCue)social.refresh();
      if(chatServer.current){
        const incoming = valid.filter(row=>row.message_at&&Date.now()+offset.current-Date.parse(row.message_at)<LEGACY_TIMEOUT&&
          chatCues.get(row.user_id)!==chatMessageKey(row));
        if(incoming.length){
          for(const row of incoming)chatCues.set(row.user_id,chatMessageKey(row));
          setChat(prev=>appendIslandChat(prev,incoming));
          setChatFeedback(prev=>prev?.kind==="streak"&&incoming.some(row=>row.user_id!==myId&&Date.parse(row.message_at)>=prev.since)?null:prev);
        }
      }
    };
    const read = async (forced=false) => {
      const at=Date.now();
      if(!active||document.hidden||reading||!forced&&at-lastPoll<(live?4400:sampled?1190:900))return;
      reading=true;lastPoll=at;
      try{
        const serverTime=at+offset.current;
        const columns="user_id,x,y,room,nickname,look,motion,activity_at,last_seen,in_room,message,message_at,message_nonce";
        const roster=()=>queryWithin(supabase.from("ganker_island_players")
          .select(columns+(ticketColumn?",ticket_number":""))
          .eq("room",room).eq("in_room",true).gt("last_seen",new Date(serverTime-EXIT_AFTER).toISOString())
          .order("last_seen",{ascending:false}).limit(ROOM_CAPACITY));
        let {data,error}=await roster();
        if(ticketColumn&&["42703","PGRST204"].includes(error?.code)&&/ticket_number/.test(error?.message??"")){
          ticketColumn=false;({data,error}=await roster());
        }
        if(error)throw error;
        if(!active)return;
        const present=(data??[]).filter(row=>playerInRoom(row,room,serverTime));
        const next=useRoomSnapshots(present.length,sampled);
        if(next!==sampled){sampled=next;setSampledRoom(next);}
        if(sampled&&channel){const old=channel;channel=null;live=false;void supabase.removeChannel(old);}
        else if(!sampled&&!channel)subscribeRoom();
        connectedAt=Date.now();setConnected(true);
        addRows(present,at);setIssue(prev=>prev==="room"?"":prev);
      }catch{if(active&&Date.now()-connectedAt>8000){setConnected(false);if(fails>2)setIssue("room");}}
      finally{reading=false;}
    };
    let readingStatus=false,lastChatCheck=0;
    const readChat=async(force=false)=>{
      if(readingStatus||!active||!force&&(chatServer.current||Date.now()-lastChatCheck<11_000))return;
      readingStatus=true;lastChatCheck=Date.now();
      try{
        const {data,error}=await queryWithin(supabase.rpc("ganker_island_chat_status"));
        if(!active)return;
        if(error)throw error;
        chatServer.current=true;setChatAvailability("ready");
        if(Number(data)>0)setMutedUntil(old=>Math.max(old,Date.now()+Math.min(86400,Number(data))*1000));
      }catch{
        if(active){chatServer.current=false;setChatAvailability("unavailable");}
      }finally{readingStatus=false;}
    };
    const pulse=async(force=false)=>{
      const now=Date.now(),stage=idleStage(lastInput.current,now);
      if(!active||leaving.current)return;
      if(stage==="expired"){void goHome.current?.("inactive");return;}
      if(pulsing||!force&&now-beat<ROOM_HEARTBEAT)return;
      pulsing=true;beat=now;
      try{
        const {data,error}=await queryWithin(supabase.rpc("ganker_island_visit",{p_action:"pulse",p_visit:currentVisit,
          p_idle_ms:Math.floor(Math.max(0,now-(lastInput.current??now)))}));
        if(!active||leaving.current)return;
        if(error)throw error;
        updateClock(data?.at,now);
        if(data?.status==="expired")void goHome.current?.("inactive");
        else if(data?.status==="superseded"||data?.status==="closed")void goHome.current?.("other");
        else if(data?.status==="present"){fails=0;updateGameLease(islandStorage(),currentVisit,Date.now(),!!gameWindowLock.current);}
      }catch(error){
        if(active&&roomFull(error))void goHome.current?.("full");
        else if(active&&++fails>=3)setIssue("room");
      }
      finally{pulsing=false;}
    };
    wakeHeartbeat.current=()=>void pulse(true);
    const visible=()=>{
      setClock(Date.now());
      if(!document.hidden){void pulse(true);void read(true);void readChat();}
    };
    const input=event=>{
      if(!event.isTrusted||event.type==="keydown"&&["Alt","Control","Meta","Shift","CapsLock","NumLock"].includes(event.key))return;
      markActivity();
    };
    function subscribeRoom(){
      const socket=supabase.channel(`ganker-island-room:${room}:${currentVisit}`);
      channel=socket;
      socket
      .on("postgres_changes", {event:"*",schema:"public",table:"ganker_island_players",filter:`room=eq.${room}`}, ({eventType,new:row}) => {
        if(!active||channel!==socket||eventType==="DELETE"||!row?.user_id)return;
        receipts.set(row.user_id,Date.now());
        const waiting=queued.get(row.user_id);
        if(!waiting||row.last_seen>=waiting.last_seen)queued.set(row.user_id,row);
        if(!updateFrame)updateFrame=window.setTimeout(()=>{
          updateFrame=0;const batch=[...queued.values()];queued.clear();addRows(batch);
        },16);
      }).subscribe(status=>{
        if(!active||channel!==socket)return;
        live=socketReady(status);
        if(live){setConnected(true);void read(true);void pulse(true);void readChat(firstStatus);firstStatus=false;}
      });
    }
    let motionFlight=null;
    const sendMotion = async (force=false) => {
      if(force&&motionFlight)await motionFlight.catch(()=>{});
      if(!active||busy||leaving.current||switching.current||!dirty.current||document.hidden)return;
      const action=String(motion.current[6]??""),now=Date.now();
      if(!force&&now-lastMotion<(sampled&&action===lastAction?1050:MOTION_MS))return;
      lastMotion=now;
      busy=true;dirty.current=false;
      const [x,y]=pos.current,look=publicLook(avatarLive.current,facing.current,currentUI.current.chatColor),encoded=JSON.stringify(look);
      try{
        const packet={x,y,motion:motion.current,...(encoded!==sentLook?{look}:{})};
        motionFlight=queryWithin(supabase.from("ganker_island_players").update(packet).eq("user_id",myId).eq("room",room).eq("visit_id",currentVisit),4300);
        const {error}=await motionFlight;
        if(error)throw error;
        lastAction=action;sentLook=encoded;
      }catch(error){if(active&&roomFull(error))void goHome.current?.("full");else if(active)dirty.current=true;}
      finally{busy=false;motionFlight=null;}
    };
    fiestaMove.current=()=>sendMotion(true);
    const leavingPage=event=>{
      if(event.persisted||leaving.current||visit.current!==currentVisit)return;
      active=false;
      // Keep the local proof until release is confirmed. If this tab dies
      // before then, the next entry can safely reclaim this exact visit.
      void (releaseGameInBackground(currentVisit)??releaseGame(currentVisit,1000).then(gameLeaveFinished,()=>false))
        .then(closed=>{if(closed)clearGameLease(islandStorage(),currentVisit);});
    };
    window.addEventListener("keydown",input,true);window.addEventListener("pointerdown",input,true);
    window.addEventListener("wheel",input,{passive:true,capture:true});
    window.addEventListener("focus",visible);window.addEventListener("pageshow",visible);
    window.addEventListener("pagehide",leavingPage);
    document.addEventListener("visibilitychange",visible);
    const sync=setInterval(sendMotion,MOTION_MS);
    const time=setInterval(()=>{setClock(Date.now());void pulse();},1000);
    const polling=setInterval(()=>{void read();void readChat();},400+Math.round(Math.random()*85));
    visible();void sendMotion();
    return () => {
      active=false;wakeHeartbeat.current=null;fiestaMove.current=null;queued.clear();receipts.clear();
      clearInterval(sync);clearInterval(time);clearInterval(polling);clearTimeout(updateFrame);
      window.removeEventListener("keydown",input,true);window.removeEventListener("pointerdown",input,true);
      window.removeEventListener("wheel",input,true);window.removeEventListener("focus",visible);
      window.removeEventListener("pageshow",visible);document.removeEventListener("visibilitychange",visible);
      window.removeEventListener("pagehide",leavingPage);
      if(channel)void supabase.removeChannel(channel);
    };
  },[entered,myId,room,supabase,social.refresh,markActivity,releaseGame,releaseGameInBackground,updateClock]);

  function mobilePlay(){
    if(!myId)return;
    setMobile(true);setInlinePlay(true);setExitReason("");
    void enterDisplay();
  }

  async function returnHome(reason=""){
    if(leaving.current)return;
    leaving.current=true;
    const currentVisit=visit.current;
    const releaseWindow=gameWindowLock.current;
    gameWindowLock.current=null;
    visit.current=null;lastInput.current=null;
    joinKey.current=null;
    const inactivity=reason==="inactive",replaced=reason==="other",full=reason==="full";
    if(inactivity||replaced||full)setExitReason(reason);
    const tryLeaveInBackground=()=>{
      void releaseGameInBackground(currentVisit)?.then(closed=>{if(closed)clearGameLease(islandStorage(),currentVisit);});
    };
    const sendLeave=currentVisit&&!replaced?releaseGame(currentVisit,1200).then(status=>{
      if(gameLeaveFinished(status))clearGameLease(islandStorage(),currentVisit);
      else if(status!=="superseded")tryLeaveInBackground();
    }).catch(tryLeaveInBackground):null;
    if(replaced&&currentVisit)clearGameLease(islandStorage(),currentVisit);
    try{
      pendingEntry.current=null;pendingSend.current=null;
      setEntered(false);setJoining(false);setSending(false);setEditing(false);
      setChatOpen(false);setChat([]);setDraft("");setPeers({});setIssue("");setChatFeedback(null);
      setInlinePlay(false);
      await Promise.all([exitDisplay(),sendLeave]);
      if(playWindow){
        if(inactivity||replaced||full){window.location.replace(`/ganker-island?${inactivity?"inactividad=1":full?"sala_llena=1":"otra_partida=1"}`);return;}
        if(new URLSearchParams(window.location.search).get("ventana")==="1"){
          window.close();
          window.setTimeout(()=>window.location.replace("/ganker-island"),140);
        }else window.location.replace("/ganker-island");
      }
    }finally{releaseWindow?.();leaving.current=false;}
  }
  goHome.current=returnHome;

  async function join() {
    if(!myId||!showPosada||pendingEntry.current)return;
    if(mobile)void enterDisplay();
    const attempt={};
    pendingEntry.current=attempt;
    setIssue("");
    setJoining(true);
    setExitReason("");
    play("entrance",true);
    const [x, y] = CABIN_ENTRANCE;
    const began=Date.now();
    try {
      const identifyBrowser=()=>getIslandBrowser(islandStorage(),()=>crypto.randomUUID());
      if(!browserKey.current)browserKey.current=navigator.locks?.request?
        await navigator.locks.request("gkg-island-browser-id",identifyBrowser):identifyBrowser();
      if(pendingEntry.current!==attempt)return;
      const storage=islandStorage();
      await recoverClosedGame(storage,navigator.locks,releaseGame);
      await waitForWardrobe();
      if(pendingEntry.current!==attempt)return;
      joinKey.current??=crypto.randomUUID();
      const {data,error}=await queryWithin(supabase.rpc("ganker_island_visit",{p_action:"join",p_look:publicLook(avatarLive.current,270,currentUI.current.chatColor),
        p_visit:joinKey.current,p_browser:browserKey.current}));
      if(pendingEntry.current!==attempt)return;
      if(error)throw error;
      if(["active_account","active_browser","refresh_required"].includes(data?.status)){setIssue(data.status);return;}
      if(data?.status!=="joined"||!data.visit||data.player?.user_id!==myId)throw Error("visit");
      const releaseWindow=await trackGameWindow(navigator.locks,data.visit);
      if(pendingEntry.current!==attempt){releaseWindow?.();return;}
      gameWindowLock.current=releaseWindow;
      visit.current=data.visit;lastInput.current=Date.now();updateClock(data.at,began);
      updateGameLease(storage,data.visit,Date.now(),!!releaseWindow);
      facing.current=270;pos.current = [x, y]; setPosition([x, y]);
      motion.current=packIslandMotion([x+.5,y+.5]);dirty.current=true;
      setPeers({[myId]:data.player});
      setRoom("cabin"); setClock(Date.now()); setEntered(true);
    } catch (error) {
      if(pendingEntry.current===attempt)setIssue(roomFull(error)?"full":missingIslandRPC(error)?"migration":"join");
    } finally {
      if(pendingEntry.current===attempt){pendingEntry.current=null;setJoining(false);}
    }
  }
  async function changeRoom(){
    const currentVisit=visit.current;
    if(switching.current||!myId||!currentVisit||leaving.current)return;
    markActivity();if(!visit.current)return;
    switching.current=true;setChanging(true);setIssue("");
    if(social.available)void social.send("stop");
    play("door",true);
    const next=room==="cabin"?"stage":"cabin";
    const [x,y]=next==="stage"?[7,7]:[7,1];
    const entryFacing=next==="stage"?270:90;
    try{
      const point=[x+.5,y+.5],fresh=packIslandMotion(point,{jump:next==="cabin"?timberHeight(...point):0});
      const {data,error}=await queryWithin(supabase.from("ganker_island_players").update({room:next,x,y,look:publicLook(avatarLive.current,entryFacing,currentUI.current.chatColor),motion:fresh})
        .eq("user_id",myId).eq("room",room).eq("visit_id",currentVisit).select().single());
      if(visit.current!==currentVisit)return;
      if(error) throw error;
      facing.current=entryFacing;pos.current=[x,y];motion.current=fresh;dirty.current=true;
      setPosition([x,y]);setChat([]);setDraft("");setChatOpen(false);setRoom(next);
      setChatFeedback(null);pendingSend.current=null;setSending(false);
      setPeers((prev)=>({...prev,[myId]:data}));
    }catch(error){setIssue(roomFull(error)?"full":"door");}
    finally{switching.current=false;setChanging(false);}
  }
  async function submitChat(event) {
    event.preventDefault();
    const message=draft.trim();
    if(!myId||!entered||!message||!chatServer.current||pendingSend.current||switching.current||mutedUntil>Date.now())return;
    markActivity();if(!visit.current)return;
    const attempt={};
    pendingSend.current=attempt;setSending(true);setChatFeedback(null);
    try{
      await flushFiestaMove();
      if(pendingSend.current!==attempt)return;
      const sent=await supabase.rpc("ganker_island_send_colored_chat",{p_message:message,p_room:room,p_color:currentUI.current.chatColor});
      const {data,error}=sent.error&&(sent.error.code==="PGRST202"||sent.error.code==="42883")?
        await supabase.rpc("ganker_island_send_chat",{p_message:message,p_room:room}):sent;
      if(pendingSend.current!==attempt)return;
      if(error)throw error;
      const now=Date.now(),wait=Math.min(86400,Math.max(0,Number(data?.wait_seconds)||0));
      if(data?.status==="sent"&&data.player?.user_id===myId&&data.player.room===room){
        const safe=data.player;
        setClock(now);
        setDraft(current=>current===draft?"":current);
        setChat(prev=>appendIslandChat(prev,[safe]));
        setPeers(prev=>prev[myId]?.last_seen>safe.last_seen?prev:{...prev,[myId]:safe});
      }else if(data?.status==="muted"){
        setClock(now);setMutedUntil(now+wait*1000);
        setDraft(current=>current===draft?"":current);
      }else{
        setChatFeedback({kind:data?.status??"error",since:now,until:now+wait*1000});
      }
    }catch(error){
      if(pendingSend.current!==attempt)return;
      if(error?.code==="PGRST202"||error?.code==="42883"){
        chatServer.current=false;setChatAvailability("unavailable");
      }else setChatFeedback({kind:"error"});
    }finally{
      if(pendingSend.current===attempt){pendingSend.current=null;setSending(false);}
    }
  }
  const move = useCallback((point,pose) => {
    const next=point.map(Math.floor);
    if(!visit.current||switching.current||!roomWalkable(next,room))return;
    const packed=packIslandMotion(point,{...pose,started:pose?.started?Math.round(pose.started+offset.current):0});
    if(next[0]===pos.current[0]&&next[1]===pos.current[1]&&packed.every((v,i)=>v===motion.current[i]))return;
    pos.current=next;motion.current=packed;
    dirty.current = true;
  }, [room]);
  const turnAvatar=useCallback((angle)=>{
    const d=((Math.round(angle*180/Math.PI)%360)+360)%360;
    if(d!==facing.current){facing.current=d;dirty.current=true;}
  },[]);
  const serverNow=clock+offset.current;
  const players = Object.values(peers).filter(p=>playerInRoom(p,room,serverNow));
  const idle=idleStage(lastInput.current,clock)==="drowsy";
  const sleepy=new Set(players.filter(p=>p.user_id===myId?idle:playerIdle(p,serverNow)).map(p=>p.user_id));
  const issueText={
    room:t("No se pudo actualizar la sala. Revisa la conexión e inténtalo de nuevo.","Couldn't refresh the room. Check your connection and try again."),
    join:t("No pudimos entrar a la isla. Inténtalo de nuevo.","Couldn't join the island. Please try again."),
    active_account:t("Ya tienes una partida activa con esta cuenta. Cierra esa partida antes de empezar otra.","This account is already in a game. Leave it before starting another."),
    active_browser:t("Ya hay una partida activa en este navegador, aunque sea con otra cuenta.","This browser already has a running game, even if it uses another account."),
    refresh_required:t("Hay una actualización de la isla. Recarga antes de entrar.","The island has been updated. Reload before entering."),
    migration:t("Falta instalar la actualización de partida única en la base de datos de la isla.","The island’s single-game database update is not installed."),
    door:t("No pudimos abrir la puerta. Vuelve a intentarlo.","Couldn't open the door. Please try again."),
    full:t("La sala está llena (100 jugadores). Inténtalo cuando se libere un lugar.","This room is full (100 players). Try again when a spot opens up."),
  };
  const chatReady=chatAvailability==="ready",muteLeft=Math.max(0,(mutedUntil-clock)/1000);
  const chatNotice=chatAvailability==="loading"?t("Abriendo el chat…","Opening chat…"):
    !chatReady?t("El chat moderado no está disponible en este momento.","Moderated chat is not available right now."):
    muteLeft>0?t("Chat bloqueado por lenguaje ofensivo. Podrás volver a escribir en ","Chat muted for offensive language. You can write again in ")+chatWait(muteLeft)+".":
    chatFeedback?.kind==="streak"&&chatFeedback.until>clock?t("Ya enviaste 10 mensajes seguidos. Espera a que escriba otra persona o a que termine la pausa.","You sent 10 messages in a row. Wait for someone else to write or for the cooldown to end."):
    chatFeedback?.kind==="rate"&&chatFeedback.until>clock?t("Espera un momento antes de enviar otro mensaje.","Wait a moment before sending another message."):
    chatFeedback?.kind==="invalid"?t("Escribe un mensaje de hasta 180 caracteres.","Write a message up to 180 characters."):
    chatFeedback&&!["rate","streak"].includes(chatFeedback.kind)?t("No se pudo enviar. Inténtalo de nuevo.","Couldn't send the message. Try again."):"";
  const screen={mode:display,toggle:toggleDisplay,landscape:toggleLandscape,rotation};
  const discordLink=discord?.startsWith("https://discord.gg/")||discord?.startsWith("https://discord.com/invite/")?discord:undefined;
  return <main ref={surface} className={`${styles.island} ${playingRoute?styles.playSurface:styles.homeSurface}`} data-display={display}
    data-title-screen={!playingRoute&&!editing||undefined}
    data-playing={entered&&playingRoute||undefined} data-mobile={mobile||undefined} style={islandThemeVars(ui.theme)} lang={ui.language==="en"?"en":"es-MX"}>
    <audio {...music.audioProps} loop preload="none" src="/ganker-island/nra-lab-christmas-640867.mp3"/>
    {!playingRoute?<>
      {!editing&&exitReason&&<div className={styles.idleExit} role="status">
        <span aria-hidden="true">{exitReason==="inactive"?"Zzz":"↪"}</span>
        <p>{exitReason==="inactive"?t("Regresaste al inicio por más de 10 minutos de inactividad. Tu sesión sigue abierta.",
          "You returned to the home screen after 10 minutes of inactivity. You are still signed in."):exitReason==="full"?issueText.full:
          t("Esa partida ya no está activa. Si estás jugando en otra ventana, vuelve a ella.","That game is no longer active. If you're playing in another window, return to it.")}</p>
        <button type="button" onClick={()=>setExitReason("")}>{t("Entendido","OK")}</button>
      </div>}
      {editing?<AvatarEditor key={avatarKey} look={avatar} accountId={myId} supabase={supabase} language={ui.language} save={saveAvatar} close={()=>setEditing(false)}/>:
        <IslandStart key={myId??"guest"} account={account} avatar={avatar} settings={settings} greet={greet}
          onEdit={()=>setEditing(true)} mobile={mobile} onMobilePlay={mobilePlay} music={music}/>}
    </>:showPosada?<PosadaWelcome settings={settings} mobile={mobile} screen={screen} joining={joining} issue={issueText[issue]} onEnter={join} music={music} onReturnHome={returnHome}/>:
      entered&&myId?<>
        <PerspectiveRoom key={room} players={players} myId={myId} position={position} clock={clock} move={move} room={room} sampledRoom={sampledRoom}
          fiestaVisit={visit.current} flushFiestaMove={flushFiestaMove} selectedItem={selectedItem} setSelectedItem={setSelectedItem}
          markActivity={markActivity} sleepy={sleepy} serverOffset={offset.current}
          changeRoom={changeRoom} changing={changing} avatar={avatar} turnAvatar={turnAvatar} settings={settings} social={social} supabase={supabase}
          chatOpen={chatOpen} setChatOpen={setChatOpen} chatReady={chatReady} screen={screen} discord={discordLink} connected={connected}
          notice={issueText[issue]} editorOpen={editing} onEditAvatar={()=>setEditing(true)} onReturnHome={returnHome}
          chatPanel={<RoomChat t={t} open={chatOpen} messages={chatReady?chat:[]} value={draft} onChange={setDraft} nameColor={ui.chatColor} onNameColor={chatColor=>updateUI({chatColor})}
            onSend={submitChat} pending={sending} notice={chatNotice} muted={muteLeft>0||!chatReady}/>}/>
        {editing&&<GameAvatarEditor t={t} look={avatar} accountId={myId} supabase={supabase} language={ui.language} save={saveAvatar} close={()=>setEditing(false)}/>}
      </>:<section className={styles.playGate}>
        <a href="/ganker-island">{t("← Volver al inicio de la isla","← Back to the island home")}</a>
        <h1>Ganker Island</h1>
        {account===undefined?<p role="status">{t("Abriendo la isla…","Opening the island…")}</p>:
          <a href="/login">{t("Inicia sesión para entrar a la posada","Sign in to enter the Posada")}</a>}
      </section>}
    {syncStatus==="local"&&myId&&!editing&&<p className={styles.playNotice} role="status">{t("El atuendo se guardó en este dispositivo. Se sincronizará al reconectar.","The outfit was saved on this device and will sync when reconnected.")}</p>}
    {display==="expanded"&&<span className={styles.visuallyHidden} role="status">{t("Vista ampliada dentro del navegador.","Expanded view within the browser.")}</span>}
  </main>;
}
