"use client";

import { useCallback,useEffect,useRef,useState } from "react";
import { initialPinata,ITEM_KINDS,MAX_ITEMS,PINATA,DROP_POINTS } from "./fiestaCatalog.mjs";
import { banquetItem,MENU,MIC_POINT } from "./banquetCatalog.mjs";
import { cleanTicket } from "./venuePlans.mjs";

const empty={items:[],pinata:initialPinata,offset:0,ready:false,delivery:null,micOnStand:true,stageRole:"guest",ticket:null};
const uuid=/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const num=(v,lo,hi,fallback)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi?v:fallback;
export function readFiesta(data,before=0,after=0){
  if(!data||!Array.isArray(data.items)||!data.pinata||!Number.isFinite(data.at))return null;
  const p=data.pinata;
  const d=data.delivery,delivery=d&&uuid.test(d.id)&&uuid.test(d.item)&&uuid.test(d.from)&&Number.isFinite(d.at)?d:null;
  return {items:data.items.filter(i=>uuid.test(i?.id??"")&&ITEM_KINDS.has(i.kind)&&num(i.style,0,19,-1)>=0&&
      (i.kind!=="food"&&i.kind!=="ice"||banquetItem(i))).slice(0,MAX_ITEMS)
      .map(i=>({id:i.id,kind:i.kind,style:i.style,bites:num(i.bites,1,3,3)})),
    pinata:{round:num(p.round,1,2147483647,1),hits:num(p.hits,0,9,0),remaining:num(p.remaining,0,4095,0),
      impact:num(p.impact,0,Number.MAX_SAFE_INTEGER,0),broken:num(p.broken,0,Number.MAX_SAFE_INTEGER,0)},
    offset:data.at-(before+after)/2,ready:true,delivery,micOnStand:data.micOnStand!==false,
    stageRole:data.stageRole==="creator"||data.stageRole==="admin"?data.stageRole:"guest",
    ...(Object.hasOwn(data,"ticket")?{ticket:cleanTicket(data.ticket)}:{})};
}

export default function useFiesta({supabase,visitId,room,flushMovement,point,lanternOpen,canReceive=false}){
  const roomReady=(room==="cabin"||room==="stage")&&Boolean(supabase&&visitId);
  const [state,setState]=useState(empty),[status,setStatus]=useState(""),[busy,setBusy]=useState(false);
  const live=useRef({point,lanternOpen,canReceive});live.current={point,lanternOpen,canReceive};
  const session=useRef(null),sequence=useRef(0),currentAction=useRef(null),poll=useRef(null);
  const request=useCallback(async (context,action,args={})=>{
    const started=Date.now(),seq=++sequence.current,abort=new AbortController();
    const timer=setTimeout(()=>abort.abort(),5000);
    try{
      const old=()=>context.supabase.rpc("ganker_island_fiesta",{p_visit:context.visitId,p_action:action,
          p_item:args.item??null,p_to:args.to??null,p_drop:args.drop??null,p_round:args.round??null});
      const extras=action==="read"&&context.extras!==false;
      const call=action==="empty"?context.supabase.rpc("ganker_island_empty_bag",{p_visit:context.visitId,p_expected:args.expected}):
        action==="claim_ticket"||action==="give_ticket"?context.supabase.rpc("ganker_island_posada_ticket",{
          p_visit:context.visitId,p_action:action==="claim_ticket"?"claim":"give",p_target:args.to??null}):
        extras?context.supabase.rpc("ganker_island_posada_read",{p_visit:context.visitId}):old();
      let {data,error}=await call.abortSignal(abort.signal);
      if(extras&&["PGRST202","42883"].includes(error?.code)){
        context.extras=false;({data,error}=await old().abortSignal(abort.signal));
      }
      if(session.current!==context)return null;
      if(error){
        if(error.code==="PGRST202"||error.code==="42883")return {status:"setup"};
        return {status:"network"};
      }
      const snap=readFiesta(data,started,Date.now());
      if(snap&&seq>=context.applied){
        context.applied=seq;
        setState(previous=>({...snap,ticket:Object.hasOwn(snap,"ticket")?snap.ticket:previous.ticket,pinata:Object.keys(snap.pinata).every(k=>snap.pinata[k]===previous.pinata[k])?previous.pinata:snap.pinata,
          items:snap.items.map(item=>previous.items.find(old=>old.id===item.id&&old.kind===item.kind&&old.style===item.style&&old.bites===item.bites)??item)}));
      }
      return data;
    }catch{return session.current===context?{status:"network"}:null;}
    finally{clearTimeout(timer);}
  },[]);
  useEffect(()=>{
    if(!roomReady)return;
    const context={supabase,visitId,applied:0};session.current=context;
    setState(empty);setStatus("");setBusy(false);
    let timer,reading=false,wait=0;
    const refresh=async()=>{
      if(session.current!==context)return;
      clearTimeout(timer);
      if(!document.hidden&&!reading&&!currentAction.current){
        reading=true;
        try{
          const result=await request(context,"read");
          if(session.current!==context)return;
          wait=result?.status==="setup"?12_000:0;
          if(result?.status==="setup")setStatus("setup");
          if(result?.status==="ok")setStatus(previous=>previous==="setup"?"":previous);
        }finally{reading=false;}
      }
      if(session.current!==context)return;
      const {point,lanternOpen,canReceive}=live.current;
      const nearby=room==="cabin"&&point&&Math.hypot(point[0]-PINATA[0],point[1]-PINATA[1])<5.2;
      const nearMic=room==="stage"&&point&&Math.hypot(point[0]-MIC_POINT[0],point[1]-MIC_POINT[1])<4.4;
      timer=setTimeout(refresh,wait||(nearby||lanternOpen?1275:canReceive||nearMic?1590:4000)+Math.random()*240);
    };
    poll.current=refresh;
    void refresh();
    window.addEventListener("focus",refresh);document.addEventListener("visibilitychange",refresh);
    return ()=>{
      if(session.current===context)session.current=null;
      currentAction.current=null;poll.current=null;clearTimeout(timer);
      window.removeEventListener("focus",refresh);document.removeEventListener("visibilitychange",refresh);
    };
  },[roomReady,room,supabase,visitId,request]);
  const act=useCallback(async (action,args={})=>{
    const context=session.current;
    if(!context||currentAction.current)return null;
    if(action==="candy"&&!(args.drop>=0&&args.drop<DROP_POINTS.length))return null;
    if(action==="serve"&&(!Number.isInteger(args.drop)||!MENU[args.drop]))return null;
    if(action==="give_ticket"&&!uuid.test(args.to??""))return null;
    if(action==="empty"&&(!Array.isArray(args.expected)||args.expected.length<1||args.expected.length>MAX_ITEMS||args.expected.some(id=>!uuid.test(id))))return null;
    const pending={};currentAction.current=pending;setBusy(true);setStatus("");
    try{
      if(!["discard","eat","empty"].includes(action))await flushMovement?.();
      if(session.current!==context)return null;
      const result=await request(context,action,args);
      if(session.current===context&&currentAction.current===pending&&result?.status)setStatus(result.status);
      return result;
    }finally{
      if(currentAction.current===pending){currentAction.current=null;setBusy(false);}
    }
  },[flushMovement,request]);
  const refresh=useCallback(()=>void poll.current?.(),[]),clearMessage=useCallback(()=>setStatus(""),[]);
  return {...state,status,busy,act,refresh,clearMessage,inform:setStatus};
}
