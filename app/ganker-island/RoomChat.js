import { useEffect,useId,useRef,useState } from "react";
import { addChatEmoji,chatColors,chatMessageKey,chatNameInk,islandEmojis,messageLimit } from "./islandChat.mjs";
import styles from "./island.module.css";

export default function RoomChat({t,open,messages,value,onChange,onSend,pending,muted,notice,nameColor,onNameColor}){
  const scroll=useRef(null),input=useRef(null),selection=useRef(null),emojiButton=useRef(null);
  const [picker,setPicker]=useState(false);
  const pickerId=useId();
  useEffect(()=>{
    if(open&&scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight;
    if(!open)setPicker(false);
  },[open,messages]);
  function rememberSelection(){
    if(input.current)selection.current=[input.current.selectionStart,input.current.selectionEnd];
  }
  function insert(emoji){
    const [start,end]=selection.current??[value.length,value.length];
    const next=addChatEmoji(value,emoji,start,end);
    if(!next)return;
    onChange(next.value);
    selection.current=[next.caret,next.caret];
    setPicker(false);
    const field=input.current;
    if(!window.matchMedia("(pointer: coarse)").matches)field?.focus({preventScroll:true});
    requestAnimationFrame(()=>field?.setSelectionRange(next.caret,next.caret));
  }

  return <>
    <div className={styles.log} ref={scroll} role="log" aria-label={t("Mensajes recientes","Recent messages")}>
      {messages.length?messages.map(item=><p key={chatMessageKey(item)}><strong className={styles.chatUserName} style={{color:chatNameInk(item.nameColor)}}>{item.nickname}:</strong> {item.message}</p>):
        <p>{t("¡Saluda a la isla!","Say hello to the island!")}</p>}
    </div>
    {notice&&<p className={styles.chatError} role={muted?"status":undefined}>{notice}</p>}
    {onNameColor&&<label className={styles.chatNameColor}><span>{t("Color de mi nombre","My name color")}</span>
      <select value={nameColor} style={{color:chatNameInk(nameColor)}} onChange={e=>onNameColor(e.target.value)}>
        {chatColors.map(([id,es,en])=><option key={id} value={id}>{t(es,en)}</option>)}
      </select></label>}
    <form className={styles.chat} onSubmit={event=>{setPicker(false);onSend(event);}}>
      <input ref={input} aria-label={t("Mensaje","Message")} placeholder={t("Escribe un mensaje…","Write a message…")}
        enterKeyHint="send" maxLength={messageLimit} value={value} onSelect={rememberSelection}
        onFocus={()=>setPicker(false)} onBlur={rememberSelection} onChange={e=>onChange(e.target.value)}/>
      <button ref={emojiButton} type="button" className={styles.emojiButton} aria-label={t("Agregar emoji","Add emoji")}
        aria-expanded={picker} aria-controls={picker?pickerId:undefined} onPointerDown={rememberSelection}
        onClick={()=>setPicker(v=>!v)}>☺</button>
      <button type="submit" disabled={pending||muted||!value.trim()}>{pending?t("Enviando…","Sending…"):t("Enviar","Send")}</button>
    </form>
    {picker&&<div id={pickerId} className={styles.emojiPicker} role="group" aria-label={t("Emojis","Emoji")}
      onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();setPicker(false);emojiButton.current?.focus();}}}>
      {islandEmojis.map(emoji=><button key={emoji} type="button" onClick={()=>insert(emoji)}>{emoji}</button>)}
    </div>}
  </>;
}
