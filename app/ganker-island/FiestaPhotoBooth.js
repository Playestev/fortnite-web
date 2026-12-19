"use client";

import { useEffect,useMemo,useRef,useState } from "react";
import { Panel } from "./FiestaUI";
import { drawFiestaPhoto,filters,photoPoseAvailable,photoPoses,PHOTO_HEIGHT,PHOTO_WIDTH } from "./fiestaPortrait.mjs";
import styles from "./fiesta.module.css";

const photoNotes={
  photo_full:["La cabina está ocupada. Hay tres lugares.","The booth is full. There are three spots."],
  photo_expired:["Tu lugar se liberó. Puedes volver a entrar.","Your spot expired. You can enter again."],
  too_far:["Acércate a la entrada de la cabina.","Move closer to the booth entrance."],
  not_here:["La cabina está en el escenario.","The photo booth is by the stage."],
  setup:["Falta instalar el SQL del banquete y la cabina.","Install the banquet and photo booth SQL first."],
  network:["No se pudo conectar con la cabina.","Could not connect to the booth."],
};
const empty=[];
const validMembers=value=>Array.isArray(value)?value.filter(m=>[1,2,3].includes(m?.seat)&&m.look&&typeof m.look==="object").slice(0,3):empty;

function usePhotoSeat(supabase,visit,flush,pose){
  const [attempt,retry]=useState(0),[state,setState]=useState({status:"joining",members:empty});
  const livePose=useRef(pose);livePose.current=pose;
  useEffect(()=>{
    if(!supabase||!visit){setState({status:"setup",members:empty});return;}
    let token;
    try{token=crypto.randomUUID();}catch{setState({status:"network",members:empty});return;}
    let live=true,timer=0,confirmed=false,errors=0;
    const request=async action=>{
      const timeout=new AbortController(),stop=setTimeout(()=>timeout.abort(),4600);
      try{
        const {data,error}=await supabase.rpc("ganker_island_photo_named",{p_visit:visit,p_token:token,p_action:action,p_pose:livePose.current}).abortSignal(timeout.signal);
        if(error)return {status:error.code==="PGRST202"||error.code==="42883"?"setup":"network"};
        return data??{status:"network"};
      }catch{return {status:"network"};}finally{clearTimeout(stop);}
    };
    const poll=async(action="touch")=>{
      if(!live)return;
      if(document.hidden&&action==="touch"){timer=setTimeout(poll,3600);return;}
      const response=await request(action);
      if(!live){if(action==="join"&&response.status==="ok")void request("leave");return;}
      if(response.status==="ok"){
        errors=0;confirmed=true;
        const members=validMembers(response.members);
        setState(prev=>prev.status==="ok"&&JSON.stringify(prev.members)===JSON.stringify(members)?prev:{status:"ok",members});
        timer=setTimeout(poll,1620);
      }else{
        const status=photoNotes[response.status]?response.status:"network";
        setState({status,members:empty});
        if(status==="network"&&confirmed&&++errors<=2)timer=setTimeout(poll,900);
      }
    };
    setState({status:"joining",members:empty});
    void Promise.resolve().then(()=>flush?.()).catch(()=>{}).then(()=>poll("join"));
    return ()=>{live=false;clearTimeout(timer);if(confirmed)void request("leave");};
  },[supabase,visit,flush,attempt]);
  return {...state,retry:()=>retry(n=>n+1)};
}

export default function FiestaPhotoBooth({supabase,visit,flush,avatar,close,t,play,language}){
  const [pose,setPose]=useState("normal"),seat=usePhotoSeat(supabase,visit,flush,pose);
  const [filter,setFilter]=useState("natural"),[frame,setFrame]=useState(true),[photo,setPhoto]=useState(null),[count,setCount]=useState(0);
  const [captureError,setCaptureError]=useState(false);
  const canvas=useRef(null),mounted=useRef(false),seated=useRef(false),countdown=useRef(0);
  const looks=useMemo(()=>seat.members.map(row=>({look:row.self?avatar:row.look,pose:row.self?pose:row.pose,nickname:row.nickname})),[seat.members,avatar,pose]);
  seated.current=seat.status==="ok"&&looks.length>0;
  useEffect(()=>{
    mounted.current=true;return ()=>{mounted.current=false;clearInterval(countdown.current);};
  },[]);
  useEffect(()=>{if(canvas.current)drawFiestaPhoto(canvas.current,looks,{filter,frame,language});},[looks,filter,frame,language]);
  useEffect(()=>{if(seat.status==="ok"&&!photoPoseAvailable(pose,looks.length))setPose("normal");},[pose,seat.status,looks.length]);
  useEffect(()=>()=>{if(photo)URL.revokeObjectURL(photo);},[photo]);
  function shoot(){
    if(!seated.current||!canvas.current||countdown.current)return;
    setCaptureError(false);let left=3;setCount(left);
    countdown.current=setInterval(()=>{
      if(!seated.current||!canvas.current||--left===0){
        clearInterval(countdown.current);countdown.current=0;setCount(0);
        if(!seated.current||!canvas.current)return;
        const surface=canvas.current;play?.("camera",true);
        surface.toBlob(file=>{
          if(!mounted.current)return;
          if(file)setPhoto(URL.createObjectURL(file));else setCaptureError(true);
        },"image/png");
      }else setCount(left);
    },720);
  }
  const preview=t("Retrato de los avatares","Avatar portrait");
  return <Panel title={t("Cabina de fotos · Ganker Games","Photo Booth · Ganker Games")} close={close} wide t={t}>
    <div className={styles.photoStatus} role="status">
      {seat.status==="ok"?`${looks.length}/3 ${t("en la cabina","in the booth")}`:seat.status==="joining"?t("Reservando lugar…","Reserving a spot…"):
        t(...(photoNotes[seat.status]??photoNotes.network))}
    </div>
    <div className={styles.photoPreview}>
      <canvas ref={canvas} width={PHOTO_WIDTH} height={PHOTO_HEIGHT} aria-label={preview} role="img" hidden={Boolean(photo)}/>
      {photo&&<img src={photo} alt={preview} width={PHOTO_WIDTH} height={PHOTO_HEIGHT}/>}
      {count>0&&<span className={styles.photoCount} aria-live="polite">{count}</span>}
    </div>
    {!photo&&<div className={styles.photoOptions}>
      <label>{t("Filtro","Filter")} <select value={filter} onChange={e=>setFilter(e.currentTarget.value)} disabled={count>0}>
        {filters.map(f=><option key={f.id} value={f.id}>{t(f.es,f.en)}</option>)}
      </select></label>
      <label>{t("Pose","Pose")} <select value={pose} onChange={e=>setPose(e.currentTarget.value)} disabled={count>0}>
        {photoPoses.map(p=><option key={p.id} value={p.id} disabled={!photoPoseAvailable(p.id,looks.length)}>{t(p.es,p.en)}</option>)}
      </select></label>
      <label><input type="checkbox" checked={frame} onChange={e=>setFrame(e.currentTarget.checked)} disabled={count>0}/>{t("Marco navideño","Christmas frame")}</label>
    </div>}
    <div className={styles.photoActions}>
      {photo?<>
        <a href={photo} download="Foto_Posada_Ganker_Games.png">{t("Guardar foto","Save photo")}</a>
        <button type="button" onClick={()=>setPhoto(null)}>{t("Otra foto","Another photo")}</button>
      </>:seat.status==="ok"?
        <button type="button" onClick={shoot} disabled={!looks.length||count>0}>{t("Tomar foto","Take photo")}</button>:
        <button type="button" disabled={seat.status==="joining"} onClick={seat.retry}>{t("Reintentar","Retry")}</button>}
    </div>
    {captureError&&<p className={styles.message} role="alert">{t("No se pudo capturar. Inténtalo otra vez.","Could not capture the photo. Try again.")}</p>}
  </Panel>;
}
