"use client";

import { memo,useEffect,useRef,useState } from "react";
import { ATLAS,MAX_ITEMS,PAINTINGS,edible,itemStyle,shareable } from "./fiestaCatalog.mjs";
import { drawFiestaItem } from "./fiestaRaster.mjs";
import { fiestaAnswer,guideTopics } from "./fiestaGuide.mjs";
import styles from "./fiesta.module.css";

export function BackpackIcon(){return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 6V4.7C8 3.8 9 3 10 3h4c1 0 2 .8 2 1.7V6M6 21h12c1 0 2-1 2-2v-8.2C20 8 17.9 6 15.2 6H8.8C6.1 6 4 8 4 10.8V19c0 1 1 2 2 2Z"/><rect x="7" y="13" width="10" height="5" rx="1.6"/><path d="M7 10h10m-2 3v2"/></svg>;}

export const FiestaItem=memo(function FiestaItem({item,size=60,className,angle=0}){
  const canvas=useRef(null),kind=item?.kind,style=item?.style;
  useEffect(()=>{
    const ctx=canvas.current?.getContext("2d");if(ctx&&kind)drawFiestaItem(ctx,{kind,style},angle);
  },[kind,style,angle,size]);
  return <canvas ref={canvas} width={size} height={size} className={className} aria-hidden="true"/>;
});

const notes={
  setup:["Falta instalar el SQL de la fiesta.","Install the Fiesta SQL migration first."],
  network:["No se pudo conectar. Inténtalo de nuevo.","Connection failed. Try again."],
  not_here:["Esta actividad está en la cabaña.","This activity is in the cabin."],
  not_allowed:["Vuelve a entrar a la cabaña.","Re-enter the cabin."],
  full:["Tu mochila está llena.","Your backpack is full."],
  target_full:["La mochila de esa persona está llena.","Their backpack is full."],
  too_far:["Acércate un poco más.","Move a little closer."],
  invalid_target:["Esa persona ya no está cerca.","That player is no longer nearby."],
  missing_item:["El objeto ya no está en tu mochila.","The item is no longer in your backpack."],
  already_taken:["Ese dulce ya no está disponible.","That candy is no longer available."],
  already_broken:["La piñata se está preparando de nuevo.","The piñata is being reset."],
  needs_stick:["Toma un palo del bote.","Take a stick from the bucket."],
  wait:["Un momento…","One moment…"],
  picked:["Guardado en tu mochila.","Added to your backpack."],
  given:["Entregado.","Delivered."],
  discarded:["Objeto tirado.","Item discarded."],
  ate:["¡Qué rico!","Delicious!"],
  broke:["¡Cayeron dulces!","Candy dropped!"],
};
export const fiestaNote=(code,t)=>notes[code]?t(...notes[code]):"";
const itemName=(item,t)=>{const a=itemStyle(item);return a?t(a.es,a.en):t("Objeto","Item");};
export const fiestaActionLabel=(a,t)=>({stick:t("Tomar palo","Take a stick"),gift:t("Recoger regalo","Pick up a present"),
  tree:t("Recoger del árbol","Collect from the tree"),hit:t("Golpear piñata","Hit the piñata"),needsStick:t("Consigue un palo","Find a stick"),
  candy:t("Recoger dulce","Pick up candy"),host:t("Hablar con Nico","Talk to Nico"),art:t("Ver el cuadro","View the painting")})[a?.id]??"";

function Panel({title,label=title,close,children}){
  const html=useRef(null);
  useEffect(()=>{
    const dialog=html.current;if(!dialog)return;
    if(!dialog.open&&typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");
    return ()=>{if(dialog.open)dialog.close?.();};
  },[]);
  return <dialog ref={html} className={styles.dialog} aria-label={label} onCancel={e=>{e.preventDefault();close();}}
    onClick={e=>{if(e.currentTarget===e.target){const q=e.currentTarget.getBoundingClientRect();if(e.clientX<q.left||e.clientX>q.right||e.clientY<q.top||e.clientY>q.bottom)close();}}}>
    <header className={styles.heading}><strong>{title}</strong><button type="button" className={styles.close} onClick={close} aria-label="Cerrar / Close">×</button></header>
    {children}
  </dialog>;
}

export function FiestaBag({game,selected,choose,receivers,close,t}){
  const item=game.items.find(x=>x.id===selected),[to,setTo]=useState(""),[giving,setGiving]=useState(false);
  const receiver=receivers.some(p=>p.user_id===to)?to:receivers[0]?.user_id??"";
  return <Panel title={<><BackpackIcon/>{t("Mochila","Backpack")} <small>{game.items.length}/{MAX_ITEMS}</small></>} label={t("Mochila","Backpack")} close={close}>
    <div className={styles.slots} aria-label={t("Objetos","Items")}>
      {Array.from({length:MAX_ITEMS},(_,i)=>{
        const slot=game.items[i];if(!slot)return <span key={`empty-${i}`} className={styles.slot} aria-hidden="true"/>;
        const name=itemName(slot,t);
        return <button key={slot.id} type="button" className={styles.slot} aria-pressed={selected===slot.id} title={name}
          aria-label={name} onClick={()=>{choose(slot.id);setGiving(false);game.clearMessage();}}><FiestaItem item={slot}/></button>;
      })}
    </div>
    <div className={styles.itemLine}><strong>{item?itemName(item,t):t("Sin objeto equipado","No item equipped")}</strong>
      {item&&<div className={styles.tools}>
        {edible(item)&&<button type="button" disabled={game.busy} onClick={()=>void game.act("eat",{item:item.id})}>{t("Comer","Eat")}</button>}
        {shareable(item)&&<button type="button" disabled={game.busy||!receivers.length} onClick={()=>setGiving(v=>!v)}>{t("Dar","Give")}</button>}
        <button type="button" disabled={game.busy} onClick={()=>void game.act("discard",{item:item.id})}>{t("Tirar","Discard")}</button>
      </div>}
    </div>
    {giving&&shareable(item)&&<form className={styles.share} onSubmit={e=>{
      e.preventDefault();if(receiver)void game.act("give",{item:item.id,to:receiver}).then(r=>{if(r?.status==="given")setGiving(false);});
    }}>
      <label><span>{t("Jugador cercano","Nearby player")}</span><select value={receiver} onChange={e=>setTo(e.currentTarget.value)}>
        {receivers.map(p=><option key={p.user_id} value={p.user_id}>{p.nickname}</option>)}
      </select></label><button type="submit" disabled={game.busy||!receiver}>{t("Entregar","Give item")}</button>
    </form>}
    <p className={styles.message} role="status">{fiestaNote(game.status,t)||(!game.ready?t("Cargando mochila…","Loading backpack…"):"")}</p>
  </Panel>;
}

export function FiestaGallery({first,close,t}){
  const [index,setIndex]=useState(first),[zoom,setZoom]=useState(1),[pan,setPan]=useState([0,0]);
  const pointer=useRef(null),tile=PAINTINGS[index];
  const select=i=>{setIndex((PAINTINGS.length+i)%PAINTINGS.length);setZoom(1);setPan([0,0]);};
  const magnify=value=>{
    setZoom(Math.max(1,Math.min(3,value)));
    if(value<=1)setPan([0,0]);
  };
  const picture=i=>({backgroundImage:`url(${ATLAS})`,backgroundPosition:`${(i%3)*50}% ${Math.floor(i/3)*100}%`});
  return <Panel title={t(tile.es,tile.en)} close={close}>
    <div className={styles.gallery} tabIndex={0} aria-label={t("Cuadro ampliable","Zoomable painting")}
      onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();select(index+(e.key==="ArrowLeft"?-1:1));}}}
      onPointerDown={e=>{if(zoom>1){pointer.current={id:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture?.(e.pointerId);}}}
      onPointerMove={e=>{
        const last=pointer.current;if(last?.id!==e.pointerId)return;
        const bound=e.currentTarget.clientWidth*(zoom-1)*.49,dx=e.clientX-last.x,dy=e.clientY-last.y;
        setPan(([x,y])=>[Math.max(-bound,Math.min(bound,x+dx)),Math.max(-bound,Math.min(bound,y+dy))]);
        pointer.current={id:e.pointerId,x:e.clientX,y:e.clientY};
      }} onPointerUp={()=>{pointer.current=null;}} onPointerCancel={()=>{pointer.current=null;}}>
      <div className={styles.painting} style={{...picture(index),transform:`translate(${pan[0]}px,${pan[1]}px) scale(${zoom})`}}/>
    </div>
    <div className={styles.galleryTools}>
      <button type="button" onClick={()=>select(index-1)} aria-label={t("Anterior","Previous")}>‹</button>
      <button type="button" onClick={()=>magnify(zoom-.5)} disabled={zoom<=1} aria-label={t("Alejar","Zoom out")}>−</button>
      <button type="button" onClick={()=>{setZoom(1);setPan([0,0]);}}>{Math.round(zoom*100)}%</button>
      <button type="button" onClick={()=>magnify(zoom+.5)} disabled={zoom>=3} aria-label={t("Acercar","Zoom in")}>+</button>
      <button type="button" onClick={()=>select(index+1)} aria-label={t("Siguiente","Next")}>›</button>
    </div>
    <div className={styles.thumbs}>{PAINTINGS.map((a,i)=><button type="button" key={a.es} onClick={()=>select(i)} aria-pressed={index===i}
      aria-label={t(a.es,a.en)} style={picture(i)}/>)}</div>
  </Panel>;
}

export function FiestaHost({english,close,t}){
  const [draft,setDraft]=useState(""),[answers,setAnswers]=useState([]),last=useRef(null);
  useEffect(()=>{last.current?.scrollIntoView({block:"nearest"});},[answers]);
  function ask(question){
    const q=question.trim();if(!q)return;
    setAnswers(old=>[...old.slice(-7),{question:q,answer:fiestaAnswer(q,english)}]);setDraft("");
  }
  return <Panel title={t("Nico · Anfitrión de la posada","Nico · Posada host")} close={close}>
    <div className={styles.answers} role="log" aria-live="polite">
      <p>{t("¡Bienvenido! Pregúntame lo que necesites sobre la posada.","Welcome! Ask me anything about the Posada.")}</p>
      {answers.map((a,i)=><div key={i} className={styles.exchange}><span>{a.question}</span><p>{a.answer}</p></div>)}
      <span ref={last}/>
    </div>
    <div className={styles.chips}>{guideTopics.slice(0,6).map(topic=><button key={topic.es} type="button" onClick={()=>ask(t(topic.es,topic.en))}>{t(topic.es,topic.en)}</button>)}</div>
    <form className={styles.ask} onSubmit={e=>{e.preventDefault();ask(draft);}}>
      <input aria-label={t("Tu pregunta","Your question")} placeholder={t("Escribe tu pregunta…","Type your question…")} maxLength={220}
        value={draft} onChange={e=>setDraft(e.currentTarget.value)}/>
      <button type="submit" disabled={!draft.trim()}>{t("Preguntar","Ask")}</button>
    </form>
  </Panel>;
}
