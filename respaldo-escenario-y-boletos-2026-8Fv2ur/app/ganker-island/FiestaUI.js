"use client";

import { memo,useEffect,useRef,useState } from "react";
import { MAX_ITEMS,drinkable,edible,itemStyle,shareable } from "./fiestaCatalog.mjs";
import { MENU } from "./banquetCatalog.mjs";
import { drawFiestaHeld,drawFiestaItem } from "./fiestaRaster.mjs";
import { fiestaAnswer,guideTopics } from "./fiestaGuide.mjs";
import styles from "./fiesta.module.css";

export function BackpackIcon(){return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 6V4.7C8 3.8 9 3 10 3h4c1 0 2 .8 2 1.7V6M6 21h12c1 0 2-1 2-2v-8.2C20 8 17.9 6 15.2 6H8.8C6.1 6 4 8 4 10.8V19c0 1 1 2 2 2Z"/><rect x="7" y="13" width="10" height="5" rx="1.6"/><path d="M7 10h10m-2 3v2"/></svg>;}

export const FiestaItem=memo(function FiestaItem({item,size=60,className,angle=0,grip=false}){
  const canvas=useRef(null),kind=item?.kind,style=item?.style,bites=item?.bites;
  useEffect(()=>{
    const ctx=canvas.current?.getContext("2d");if(!ctx||!kind)return;
    const still=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paint=()=>{if(!document.hidden)(grip?drawFiestaHeld:drawFiestaItem)(ctx,{kind,style,bites},angle,still?-1:(performance.now()%100_000)/1000);};
    paint();
    if(grip&&kind==="sparkler"&&!still){const id=setInterval(paint,86);return ()=>clearInterval(id);}
  },[kind,style,bites,angle,size,grip]);
  return <canvas ref={canvas} width={size} height={size} className={className} data-stick={grip&&kind==="stick"||undefined} data-palm={grip?kind:undefined} aria-hidden="true"/>;
});

const notes={
  emptied:["Mochila vacía. Si llevabas el micrófono, volvió al escenario.","Backpack emptied. If you had the microphone, it went back to the stage."],
  bag_changed:["La mochila cambió. Revísala antes de confirmar otra vez.","The backpack changed. Review it before confirming again."],
  setup:["Falta instalar el SQL de la fiesta.","Install the Fiesta SQL migration first."],
  network:["No se pudo conectar. Inténtalo de nuevo.","Connection failed. Try again."],
  not_here:["Esta actividad no está disponible aquí.","This activity isn't available here."],
  not_allowed:["Vuelve a entrar a la cabaña.","Re-enter the cabin."],
  full:["Tu mochila está llena.","Your backpack is full."],
  target_full:["La mochila de esa persona está llena.","Their backpack is full."],
  too_far:["Acércate un poco más.","Move a little closer."],
  invalid_target:["Esa persona ya no está cerca.","That player is no longer nearby."],
  missing_item:["El objeto ya no está en tu mochila.","The item is no longer in your backpack."],
  already_taken:["Ese dulce ya no está disponible.","That candy is no longer available."],
  already_broken:["La piñata se está preparando de nuevo.","The piñata is being reset."],
  needs_stick:["Toma un palo del bote.","Take a stick from the bucket."],
  equip_stick:["Equipa el palo en la mochila.","Equip the stick in your backpack."],
  wait:["Un momento…","One moment…"],
  picked:["Guardado en tu mochila.","Added to your backpack."],
  given:["Entregado.","Delivered."],
  received:["Lo recibiste en tu mochila.","Added to your backpack."],
  mic_busy:["Alguien está usando el micrófono.","Someone is using the microphone."],
  mic_returned:["Micrófono devuelto.","Microphone returned."],
  stage_staff:["Solo el creador y los administradores pueden usar el escenario.","Only the creator and administrators can use the stage."],
  discarded:["Objeto tirado.","Item discarded."],
  ate:["¡Qué rico!","Delicious!"],
  broke:["¡Cayeron dulces!","Candy dropped!"],
};
export const fiestaNote=(code,t)=>notes[code]?t(...notes[code]):"";
const itemName=(item,t)=>{const a=itemStyle(item);return a?t(a.es,a.en):t("Objeto","Item");};
export const fiestaActionLabel=(a,t)=>({stick:t("Tomar palo","Take a stick"),gift:t("Recoger regalo","Pick up a present"),
  tree:t("Recoger del árbol","Collect from the tree"),hit:t("Golpear piñata","Hit the piñata"),
  needsStick:a?.equip?t("Equipa el palo","Equip the stick"):t("Consigue un palo","Find a stick"),
  candy:t("Recoger dulce","Pick up candy"),host:t("Hablar con ","Talk to ")+(a?.host?.name??"Nico"),
  banquet:t("Servirse","Serve yourself"),ice:t("Tomar helado","Take an ice cream"),photo:t("Cabina de fotos","Photo booth"),
  mic:t("Tomar micrófono","Pick up microphone"),returnMic:t("Devolver micrófono","Return microphone"),sparkler:t("Tomar bengala","Take sparkler")})[a?.id]??"";

export function Panel({title,label=title,close,children,wide=false}){
  const html=useRef(null),heading=useRef(null);
  useEffect(()=>{
    const dialog=html.current;if(!dialog)return;
    if(!dialog.open&&typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");
    heading.current?.focus({preventScroll:true});
    return ()=>{if(dialog.open)dialog.close?.();};
  },[]);
  return <dialog ref={html} className={styles.dialog} data-wide={wide||undefined} aria-label={label} onCancel={e=>e.preventDefault()}>
    <header className={styles.heading}><strong ref={heading} tabIndex={-1}>{title}</strong><button type="button" className={styles.close} onClick={close} aria-label="Cerrar / Close">×</button></header>
    {children}
  </dialog>;
}

export function FiestaBag({game,selected,choose,receivers,close,t,startGiving=false,eat,give}){
  const item=game.items.find(x=>x.id===selected),[to,setTo]=useState(""),[giving,setGiving]=useState(startGiving);
  const [emptying,setEmptying]=useState(null);
  const receiver=receivers.some(p=>p.user_id===to)?to:receivers[0]?.user_id??"";
  async function emptyBag(){
    if(!emptying||game.busy)return;
    const result=await game.act("empty",{expected:emptying});
    if(result?.status==="emptied")choose("");
    if(result?.status==="emptied"||result?.status==="bag_changed")setEmptying(null);
  }
  return <Panel title={<><BackpackIcon/>{t("Mochila","Backpack")} <small>{game.items.length}/{MAX_ITEMS}</small></>} label={t("Mochila","Backpack")} close={close}>
    <div className={styles.slots} aria-label={t("Objetos","Items")}>
      {Array.from({length:MAX_ITEMS},(_,i)=>{
        const slot=game.items[i];if(!slot)return <span key={`empty-${i}`} className={styles.slot} aria-hidden="true"/>;
        const name=itemName(slot,t);
        return <button key={slot.id} type="button" disabled={Boolean(emptying)} className={styles.slot} aria-pressed={selected===slot.id} title={name}
          aria-label={name} onClick={()=>{choose(selected===slot.id?"":slot.id);setGiving(false);game.clearMessage();}}><FiestaItem item={slot}/></button>;
      })}
    </div>
    <div className={styles.itemLine}><strong>{item?itemName(item,t):t("Sin objeto equipado","No item equipped")}{edible(item)&&<small className={styles.bites}>{item.bites}/3 {drinkable(item)?t("sorbos","sips"):t("mordidas","bites")}</small>}</strong>
      {item&&!emptying&&<div className={styles.tools}>
        {edible(item)&&<button type="button" disabled={game.busy} onClick={()=>void eat(item,true)}>{drinkable(item)?t("Beber","Drink"):t("Comer","Eat")}</button>}
        {shareable(item)&&<button type="button" disabled={game.busy} onClick={()=>setGiving(v=>!v)}>{t("Dar","Give")}</button>}
        <button type="button" disabled={game.busy} onClick={()=>void game.act("discard",{item:item.id})}>{t("Tirar","Discard")}</button>
      </div>}
    </div>
    {!emptying?<div className={styles.bagFooter}><button type="button" disabled={game.busy||game.items.length===0} onClick={()=>{
      setGiving(false);setEmptying(game.items.map(slot=>slot.id));game.clearMessage();
    }}>{t("Vaciar mochila","Empty backpack")}</button></div>:
      <div className={styles.emptyConfirm} role="group" aria-label={t("Confirmar que quieres vaciar la mochila","Confirm empty backpack")}>
        <p>{t(`¿Quitar los ${emptying.length} objetos? No se pueden recuperar.`,`Remove all ${emptying.length} items? They can't be recovered.`)}</p>
        <div><button type="button" disabled={game.busy} onClick={()=>setEmptying(null)}>{t("Cancelar","Cancel")}</button>
          <button type="button" className={styles.emptyDanger} disabled={game.busy} onClick={()=>void emptyBag()}>{t("Sí, vaciar todo","Yes, empty it")}</button></div>
      </div>}
    {giving&&shareable(item)&&!receivers.length&&<p className={styles.message}>{t("Acércate a alguien para darle el objeto.","Move closer to someone to give them the item.")}</p>}
    {giving&&shareable(item)&&Boolean(receivers.length)&&<form className={styles.share} onSubmit={e=>{
      e.preventDefault();if(receiver)void give(item,receiver);
    }}>
      <label><span>{t("Jugador cercano","Nearby player")}</span><select value={receiver} onChange={e=>setTo(e.currentTarget.value)}>
        {receivers.map(p=><option key={p.user_id} value={p.user_id}>{p.nickname}</option>)}
      </select></label><button type="submit" disabled={game.busy||!receiver}>{t("Entregar","Give item")}</button>
    </form>}
    <p className={styles.message} role="status">{fiestaNote(game.status,t)||(!game.ready?t("Cargando mochila…","Loading backpack…"):"")}</p>
  </Panel>;
}

export function FiestaMenu({game,serve,close,t}){
  return <Panel title={t("Mesa navideña","Christmas table")} close={close} wide>
    <div className={styles.menuTiles}>
      {MENU.map((dish,i)=><button type="button" key={dish.en} disabled={game.busy} onClick={()=>void serve(i)}>
        <FiestaItem item={{kind:"food",style:i}} size={84}/><span>{t(dish.es,dish.en)}</span>
      </button>)}
    </div>
    <p className={styles.message} role="status">{fiestaNote(game.status,t)}</p>
  </Panel>;
}

export function FiestaHost({host,english,close,t}){
  const [draft,setDraft]=useState(""),[answers,setAnswers]=useState([]),last=useRef(null);
  useEffect(()=>{last.current?.scrollIntoView({block:"nearest"});},[answers]);
  function ask(question){
    const q=question.trim();if(!q)return;
    setAnswers(old=>[...old.slice(-7),{question:q,answer:fiestaAnswer(q,english,host)}]);setDraft("");
  }
  const title=`${host?.name??"Nico"} · ${host?.id==="clara"?t("Anfitriona","Host"):t("Anfitrión","Host")}`;
  return <Panel title={title} close={close}>
    <div className={styles.answers} role="log" aria-live="polite">
      <p>{t("¡Bienvenido! Pregúntame lo que necesites sobre la posada.","Welcome! Ask me anything about the Posada.")}</p>
      {answers.map((a,i)=><div key={i} className={styles.exchange}><span>{a.question}</span><p>{a.answer}</p></div>)}
      <span ref={last}/>
    </div>
    <div className={styles.chips}>{[...guideTopics.slice(0,5),...guideTopics.slice(10)].map(topic=><button key={topic.es} type="button" onClick={()=>ask(t(topic.es,topic.en))}>{t(topic.es,topic.en)}</button>)}</div>
    <form className={styles.ask} onSubmit={e=>{e.preventDefault();ask(draft);}}>
      <input aria-label={t("Tu pregunta","Your question")} placeholder={t("Escribe tu pregunta…","Type your question…")} maxLength={220}
        value={draft} onChange={e=>setDraft(e.currentTarget.value)}/>
      <button type="submit" disabled={!draft.trim()}>{t("Preguntar","Ask")}</button>
    </form>
  </Panel>;
}
