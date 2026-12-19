import {memo,useEffect,useId,useRef,useState} from "react";
import KnightAvatar from "./KnightAvatar";
import {emotePose,pairEmotes,soloEmotes} from "./islandEmotes.mjs";
import {danceEmotes} from "./islandDances.mjs";
import {GkgCloseIcon} from "../_components/GkgIcons";
import styles from "./island.module.css";

const label=(item,t)=>t(item.es,item.en);
export const pairLabel=(id,t)=>{const item=pairEmotes.find(item=>item.id===id);return item?label(item,t):t("Emote de pareja","Partner emote");};

function Dialog({t,title,onClose,children,wheel,card}){
  const titleId=useId(),close=useRef(null);
  useEffect(()=>{close.current?.focus({preventScroll:true});},[]);
  return <div className={`${styles.socialOverlay} ${card?styles.cardOverlay:""}`} onClick={e=>{if(e.currentTarget===e.target)onClose();}}>
    <section className={`${styles.socialDialog} ${wheel?styles.wheelDialog:card?styles.cardDialog:""}`} role="dialog" aria-modal="true" aria-labelledby={titleId}
      onKeyDown={e=>{
        if(e.key==="Escape"){e.preventDefault();e.stopPropagation();onClose();return;}
        if(e.key!=="Tab")return;
        const items=[...e.currentTarget.querySelectorAll("button:not([disabled]), a[href]")];
        if(items.length&&(e.shiftKey&&e.target===items[0]||!e.shiftKey&&e.target===items.at(-1))){
          e.preventDefault();(e.shiftKey?items.at(-1):items[0]).focus();
        }
      }}>
      <header><h2 id={titleId}>{title}</h2><button type="button" ref={close} aria-label={t("Cerrar","Close")} onClick={onClose}><GkgCloseIcon size={20}/></button></header>
      {children}
    </section>
  </div>;
}

const gestures=[...soloEmotes,...pairEmotes];
const thumbs={wave:890,sit:470,laugh:1060,floorlaugh:2040,kiss:1120,hug:1500,sidewalk:900,hands:900};
const compactLabels={sit:["Sentarse","Sit down"],floorlaugh:["Risa en el piso","Floor laugh"],sidewalk:["Paseo abrazados","Walk together"],kiss:["Lanzar beso","Blow a kiss"],
  danceMix:["Remix","Remix"],danceJump:["Salto con mano","Hand-up jump"]};
const EmoteMini=memo(function EmoteMini({id,look,frame}){
  const pair=pairEmotes.some(item=>item.id===id),walk=id==="hands"||id==="sidewalk",hug=id==="hug";
  const duration=(soloEmotes.find(item=>item.id===id)??danceEmotes.find(item=>item.id===id))?.ms||1900;
  const moment=frame==null?(thumbs[id]??(id==="danceJump"?805:duration*.39)):id==="sit"?Math.min(550,frame):id==="hug"?frame%3200:pair?450+frame%1450:frame%duration;
  const step=frame==null?3:frame/90;
  return <span className={styles.emoteThumbnail} data-duet={pair||undefined} aria-hidden="true">
    <KnightAvatar look={look} grounded yaw={id==="sit"||id==="floorlaugh"?1.1:hug?-.95:.25} emote={emotePose(id,0,moment,1,true)} walking={walk} stepFrame={step}/>
    {pair&&<KnightAvatar look={look} grounded yaw={hug?.95:.25} emote={emotePose(id,0,moment,-1,false)} walking={walk} stepFrame={step}/>}
  </span>;
});

export function EmoteWheel({t,onClose,onSolo,onPair,keyName,look,touch,page="gestures",onPage}){
  const [preview,setPreview]=useState(()=>page==="dances"?danceEmotes[0].id:gestures[0].id),[elapsed,setElapsed]=useState(null);
  const wheelItems=page==="dances"?danceEmotes:gestures;
  const pickPage=key=>{onPage?.(key);setPreview(key==="dances"?danceEmotes[0].id:gestures[0].id);};
  useEffect(()=>{
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const started=performance.now();setElapsed(0);
    const timer=setInterval(()=>{if(!document.hidden)setElapsed(performance.now()-started);},115);
    return ()=>clearInterval(timer);
  },[preview]);
  return <Dialog t={t} title={t("Rueda de gestos","Gesture wheel")} onClose={onClose} wheel>
    <div className={styles.wheelTabs} role="group" aria-label={t("Cambiar rueda","Switch wheel")}>
      <button type="button" aria-pressed={page==="gestures"} onClick={()=>pickPage("gestures")}>{t("Gestos","Gestures")}</button>
      <button type="button" aria-pressed={page==="dances"} onClick={()=>pickPage("dances")}>{t("Bailes","Dances")}</button>
    </div>
    <div className={styles.emoteWheel} role="group" aria-label={page==="dances"?t("Elige un baile","Choose a dance"):t("Elige un gesto","Choose a gesture")}>
      <span className={styles.wheelCore} aria-hidden="true"><EmoteMini id={preview} look={look} frame={elapsed}/><small>{touch?t("Vista previa","Preview"):keyName}</small></span>
      {wheelItems.map((item,i)=>{
        const a=i*.785398163-Math.PI/2,pair=page==="gestures"&&i>=soloEmotes.length;
        return <button key={item.id} type="button" data-pair={pair||undefined} aria-label={label(item,t)} title={label(item,t)}
          style={{left:`${50+36*Math.cos(a)}%`,top:`${50+36*Math.sin(a)}%`}} onPointerEnter={()=>setPreview(item.id)} onFocus={()=>setPreview(item.id)}
          onClick={()=>pair?onPair(item.id):onSolo(item.id)}>
          <EmoteMini id={item.id} look={look}/><span className={styles.emoteCaption}>{compactLabels[item.id]?t(...compactLabels[item.id]):label(item,t)}</span>
        </button>;
      })}
    </div>
    <p className={styles.wheelNote}>{page==="dances"?t("El baile se repite hasta que lo detengas.","The dance loops until you stop it."):
      t("Los gestos en pareja requieren permiso y seguimiento mutuo.","Partner gestures need consent and a mutual follow.")}</p>
  </Dialog>;
}

const safePhoto=src=>typeof src==="string"&&(/^(https:\/\/|\/(?!\/))/i.test(src))?src:null;

export function PlayerCard({t,player,supabase,onClose,onPair}){
  const [profile,setProfile]=useState(undefined),[following,setFollowing]=useState(null),[busy,setBusy]=useState(false),[issue,setIssue]=useState(false);
  const request=useRef(null),id=player.user_id;

  async function requestFollow(action,signal){
    const {data}=await supabase.auth.getSession();
    const token=data?.session?.access_token;
    if(!token)throw new Error("session");
    const response=await fetch(action?"/api/community/follow":"/api/community/social",{
      method:action?"POST":"GET",cache:"no-store",signal,
      headers:{Authorization:`Bearer ${token}`,...(action?{"Content-Type":"application/json"}:{})},
      ...(action?{body:JSON.stringify({target_profile_id:id,action})}:{}),
    });
    const result=await response.json();
    if(!response.ok||!Array.isArray(result.followingIds))throw new Error("follow");
    return result.followingIds.some(value=>String(value)===id);
  }

  useEffect(()=>{
    const controller=new AbortController();request.current=controller;
    (async()=>{
      try{
        const {data,error}=await supabase.rpc("ganker_island_card",{p_target:id});
        if(controller.signal.aborted)return;
        if(error)throw error;
        if(data?.id!==id){setProfile(null);return;}
        setProfile(data);
        const value=await requestFollow(null,controller.signal);
        if(!controller.signal.aborted)setFollowing(value);
      }catch{
        if(!controller.signal.aborted){setProfile(prev=>prev===undefined?null:prev);setIssue(true);}
      }
    })();
    return ()=>controller.abort();
  },[id,supabase]);

  async function follow(){
    if(busy||!profile)return;
    const signal=request.current?.signal;
    setBusy(true);setIssue(false);
    try{
      const value=await requestFollow(following===null?null:following?"unfollow":"follow",signal);
      if(signal?.aborted)return;
      if(following!==null&&value!==following)setProfile(prev=>({...prev,followers:Number.isFinite(prev.followers)?Math.max(0,prev.followers+(value?1:-1)):null}));
      setFollowing(value);
    }catch{if(!signal?.aborted)setIssue(true);}
    finally{if(!signal?.aborted)setBusy(false);}
  }

  return <Dialog t={t} title={t("Tarjeta del jugador","Player card")} onClose={onClose} card>
    {profile===undefined?<p role="status">{t("Abriendo la tarjeta…","Opening the player card…")}</p>:
      !profile?<p role="status">{t("Este perfil no está disponible públicamente.","This profile is not publicly available.")}</p>:
        <>
          <div className={styles.cardPortraits}>
            <div className={styles.cardProfilePhoto}>
              {safePhoto(profile.photo)?<img alt={t("Foto de perfil","Profile picture")} src={safePhoto(profile.photo)} referrerPolicy="no-referrer"/>:
                <svg viewBox="0 0 32 32" width="31" height="31" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="16" cy="11" r="5"/><path d="M6 28v-2a10 10 0 0 1 20 0v2"/></svg>}
            </div>
            <div className={styles.cardMiniAvatar}><KnightAvatar look={player.look} preview yaw={.27}/></div>
          </div>
          <h3 className={styles.cardUsername}>{profile.username}</h3>
          <dl className={styles.cardFacts}>
            {Number.isInteger(profile.age)&&<div><dt>{t("Edad","Age")}</dt><dd>{profile.age}</dd></div>}
            {profile.country&&<div><dt>{t("País","Country")}</dt><dd>{profile.country}</dd></div>}
            {Number.isInteger(profile.followers)&&<div><dt>{t("Seguidores","Followers")}</dt><dd>{profile.followers}</dd></div>}
          </dl>
          <button className={styles.cardFollow} type="button" onClick={follow} disabled={busy||following===null&&!issue} aria-pressed={following??undefined}>
            {busy?t("Guardando…","Saving…"):following===null?t("Consultar seguimiento","Check follow status"):following?t("Dejar de seguir","Unfollow"):t("Seguir","Follow")}
          </button>
          {issue&&<p role="status">{t("No se pudo consultar o cambiar el seguimiento.","The follow status could not be loaded or updated.")}</p>}
          {onPair&&<div className={styles.cardPairActions}>
            {pairEmotes.map(item=><button key={item.id} type="button" onClick={()=>onPair(item.id,id)}><span aria-hidden="true">{item.icon}</span>{label(item,t)}</button>)}
          </div>}
        </>}
  </Dialog>;
}

export function DuetBanner({t,social,myId,selection,onClear,onInvite,onStop,clock,needRoom}){
  const incoming=social.pending.find(item=>item.incoming&&clock<item.expires),
    pending=social.pending.find(item=>!item.incoming&&clock<item.expires),
    active=social.pairs.find(pair=>(pair.leader===myId||pair.follower===myId)&&clock<pair.expires);
  const notices={
    mutual_required:t("Para hacer ese emote deben seguirse los dos.","You both need to follow each other for that emote."),
    not_near:t("Acércate al otro personaje dentro de la sala.","Move closer to the other player in the room."),
    not_allowed:t("No se puede enviar una invitación a ese perfil.","An invitation cannot be sent to that profile."),
    busy:t("Uno de ustedes ya tiene un emote o una invitación pendiente.","One of you already has a duet or invitation."),
    expired:t("La invitación caducó.","The invitation expired."),
    wait:t("Espera unos segundos antes de enviar otra invitación.","Wait a few seconds before sending another invitation."),
    error:t("No se pudo completar la interacción.","The interaction couldn't be completed."),
  };
  if(!incoming&&!pending&&!active&&!selection&&!needRoom&&!notices[social.notice])return null;
  return <aside className={styles.duetBanner} aria-label={t("Interacciones","Interactions")}>
    {incoming?<>
      <span>{incoming.name} · {pairLabel(incoming.kind,t)}</span>
      <div><button type="button" disabled={social.busy} onClick={()=>onInvite(incoming,true)}>{t("Aceptar","Accept")}</button>
        <button type="button" disabled={social.busy} onClick={()=>onInvite(incoming,false)}>{t("Rechazar","Decline")}</button></div>
    </>:active?<>
      <span>{pairLabel(active.kind,t)}{active.kind!=="hug"?(active.leader===myId?t(" · Tú guías"," · You lead"):t(" · Te está guiando"," · Following the leader")):""}</span>
      <button type="button" disabled={social.busy} onClick={onStop}>{t("Soltar","Stop")}</button>
    </>:pending?<>
      <span>{t("Esperando permiso de ","Waiting for permission from ")}{pending.name}</span>
      <button type="button" disabled={social.busy} onClick={onStop}>{t("Cancelar","Cancel")}</button>
    </>:selection?<>
      <span>{pairLabel(selection,t)} · {t("Elige a un jugador cercano.","Choose a nearby player.")}</span>
      <button type="button" onClick={onClear}>{t("Cancelar","Cancel")}</button>
    </>:<span role="status">{needRoom?t("Busquen un espacio más amplio y vuelvan a intentarlo.","Find more room and try again."):notices[social.notice]}</span>}
  </aside>;
}
