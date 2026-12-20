"use client";

import {useEffect,useRef,useState} from "react";
import {enrollAccountPasskey,listAccountPasskeys,PASSKEY_LIMIT,passkeyErrorKey,passkeySupported} from "../_lib/gkgAccountAccess.mjs";
import styles from "./GkgAccountAccess.module.css";

const enabled=process.env.NEXT_PUBLIC_GKG_PASSKEYS==="1";
const issues={
  limit:["Ya tienes 4 llaves. Quita una antes de agregar otra.","You already have 4 passkeys. Remove one before adding another."],
  busy:["Ya hay otro registro abierto. Termínalo o cancélalo.","Finish or cancel the passkey setup already in progress."],
  cancelled:["No se confirmó el registro de la llave.","The passkey setup was not confirmed."],
  disabled:["Las llaves de acceso todavía no están habilitadas.","Passkeys have not been enabled yet."],
  duplicate:["Este gestor o dispositivo ya tiene una llave registrada para esta cuenta.","This manager or device already has a passkey registered for this account."],
  unavailable:["No se pudo completar la operación. Actualiza la lista e intenta otra vez.","We couldn't complete this action. Refresh the list and try again."],
};

export default function GkgPasskeySettings(props){
  return enabled&&props.userId?<PasskeyPanel {...props}/>:null;
}

function PasskeyPanel({supabase,userId,english=false}){
  const [keys,setKeys]=useState(null),[support,setSupport]=useState(false),[action,setAction]=useState(""),[pending,setPending]=useState(null);
  const [edit,setEdit]=useState(""),[message,setMessage]=useState(null),[refresh,setRefresh]=useState(0);
  const flight=useRef(null);
  const t=(es,en)=>english?en:es;
  const auth=supabase.auth;

  useEffect(()=>{
    let active=true;
    setSupport(passkeySupported(window)&&typeof auth.registerPasskey==="function");
    listAccountPasskeys(auth).then(data=>{
      if(active)setKeys(data);
    }).catch(error=>{
      if(active){setKeys(null);setMessage({error:passkeyErrorKey(error)});}
    });
    return ()=>{
      active=false;flight.current?.abort();flight.current=null;
    };
  },[auth,refresh,userId]);

  async function act(kind){
    if(flight.current||!keys)return;
    const controller=new AbortController();
    flight.current=controller;setAction(kind);setMessage(null);
    try{
      let changed;
      if(kind==="add"){
        const enroll=()=>enrollAccountPasskey(auth,controller.signal);
        const locks=window.navigator.locks;
        changed=locks?await locks.request(`gkg-passkey:${userId}`,{ifAvailable:true},lock=>{
          if(!lock)throw Object.assign(new Error("Passkey enrollment in progress"),{code:"gkg_passkey_busy"});
          return enroll();
        }):await enroll();
      }else if(kind==="delete"){
        const {error}=await auth.passkey.delete({passkeyId:pending.id});
        if(error)throw error;
      }else if(kind==="rename"){
        const friendlyName=edit.trim();
        if(!friendlyName)return;
        const {error}=await auth.passkey.update({passkeyId:pending.id,friendlyName});
        if(error)throw error;
        changed={id:pending.id,friendly_name:friendlyName};
      }
      if(controller.signal.aborted)return;
      setPending(null);
      const notes={add:["Llave registrada.","Passkey registered."],delete:["Llave eliminada de Ganker Games.","Passkey removed from Ganker Games."],rename:["Nombre actualizado.","Name updated."]};
      setMessage({success:notes[kind]});
      // Reflect a successful change immediately, even if fetching the new list fails.
      setKeys(items=>kind==="add"?[...items.filter(key=>key.id!==changed.id),changed]:kind==="delete"?
        items.filter(key=>key.id!==pending.id):items.map(key=>key.id===changed.id?{...key,...changed}:key));
      try{
        const current=await listAccountPasskeys(auth);
        if(!controller.signal.aborted)setKeys(current);
      }catch{/* The action already succeeded. The list can be refreshed manually. */}
    }catch(error){
      if(!controller.signal.aborted){
        const key=passkeyErrorKey(error);setMessage({error:key});
        if(key==="limit")try{
          const current=await listAccountPasskeys(auth);
          if(!controller.signal.aborted)setKeys(current);
        }catch{/* Show the limit message even if the list cannot refresh. */}
      }
    }finally{
      if(flight.current===controller){flight.current=null;setAction("");}
    }
  }

  return <section className={styles.settings} aria-label={t("Huella y llaves de acceso","Fingerprint and passkeys")}>
    <header className={styles.heading}><h3>{t("Huella y llaves de acceso","Fingerprint and passkeys")}</h3>
      {keys&&<span className={styles.badge}>{keys.length} / {PASSKEY_LIMIT}</span>}
    </header>
    <p className={styles.caption}>{t("Tu dispositivo decide si confirma con huella, rostro, PIN o una llave. Ganker Games no recibe ni guarda tus huellas.","Your device may use a fingerprint, face, PIN or security key. Ganker Games never receives or stores your fingerprints.")}</p>
    {!support&&<p className={styles.caption}>{t("Para agregar una llave usa un navegador compatible en una página segura (HTTPS).","Use a supported browser and secure page (HTTPS) to add a passkey.")}</p>}
    <div className={styles.row}>
      <button className={styles.button} type="button" disabled={!support||!keys||keys.length>=PASSKEY_LIMIT||!!action} onClick={()=>act("add")}>
        {action==="add"?t("Esperando al dispositivo…","Waiting for your device…"):t("Agregar llave de acceso","Add a passkey")}
      </button>
      <button className={styles.button} type="button" disabled={!!action} onClick={()=>{setKeys(null);setPending(null);setMessage(null);setRefresh(n=>n+1);}}>{t("Actualizar lista","Refresh list")}</button>
    </div>
    {message?.error&&<p className={styles.error} role="alert">{t(...(issues[message.error]??issues.unavailable))}</p>}
    {message?.success&&<p role="status" className={styles.caption}>{t(...message.success)}</p>}
    {!keys&&!message&&<p role="status" className={styles.caption}>{t("Consultando tus llaves…","Loading your passkeys…")}</p>}
    {keys?.length===0&&<p className={styles.caption}>{t("Todavía no hay llaves registradas.","You have no registered passkeys yet.")}</p>}
    {!!keys?.length&&<ul className={styles.keys}>{keys.map((key,i)=>{
      const label=key.friendly_name?.trim()||t(`Llave ${i+1}`,`Passkey ${i+1}`);
      const active=pending?.id===key.id;
      return <li className={styles.key} key={key.id}>
        <div className={styles.row}><strong>{label}</strong>
          <button type="button" className={styles.button} disabled={!!action} onClick={()=>{setEdit(label);setPending({id:key.id,kind:"rename"});}} aria-label={t(`Cambiar nombre de ${label}`,`Rename ${label}`)}>{t("Renombrar","Rename")}</button>
          <button type="button" className={styles.button} disabled={!!action} onClick={()=>setPending({id:key.id,kind:"delete"})} aria-label={t(`Quitar ${label}`,`Remove ${label}`)}>{t("Quitar","Remove")}</button>
        </div>
        {active&&<div className={styles.confirm}>
          {pending.kind==="rename"?<label>{t("Nombre de la llave","Passkey name")}<input className={styles.field} value={edit} maxLength={120} disabled={!!action} onChange={e=>setEdit(e.target.value)}/></label>:
            <p className={styles.caption}>{t("Ya no podrás entrar con esta llave, pero tu contraseña seguirá funcionando.","You won't be able to sign in with this passkey, but your password will still work.")}</p>}
          <div className={styles.row}>
            <button type="button" className={styles.button} disabled={!!action} onClick={()=>setPending(null)}>{t("Cancelar","Cancel")}</button>
            <button type="button" className={styles.button} disabled={!!action||pending.kind==="rename"&&!edit.trim()} onClick={()=>act(pending.kind)}>{pending.kind==="rename"?t("Guardar nombre","Save name"):t("Confirmar que quiero quitarla","Confirm removal")}</button>
          </div>
        </div>}
      </li>;
    })}</ul>}
  </section>;
}
