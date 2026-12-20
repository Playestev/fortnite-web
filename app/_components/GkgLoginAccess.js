"use client";

import {useEffect,useRef,useState} from "react";
import {googleRedirect,loginContext,passkeyErrorKey,passkeySupported,savedSessionState} from "../_lib/gkgAccountAccess.mjs";
import styles from "./GkgAccountAccess.module.css";

const googleOn=process.env.NEXT_PUBLIC_GKG_GOOGLE==="1";
const passkeysOn=process.env.NEXT_PUBLIC_GKG_PASSKEYS==="1";
const passkeyIssues={
  cancelled:"No se confirmó la llave. Puedes volver a intentarlo o usar tu contraseña.",
  disabled:"El acceso con llave todavía no está habilitado.",
  missing:"No se encontró una llave registrada en esta cuenta. Entra con tu contraseña para configurar una.",
  unavailable:"No se pudo entrar con la llave. Intenta otra vez o usa tu contraseña.",
};

export default function GkgLoginAccess({supabase,mode}){
  const [ready,setReady]=useState(false),[status,setStatus]=useState("checking"),[canPasskey,setCanPasskey]=useState(false);
  const [busy,setBusy]=useState(""),[error,setError]=useState(""),[tryAgain,poke]=useState(0);
  const work=useRef(null);

  useEffect(()=>{
    if(mode!=="login")return;
    let active=true,inProgress=false;
    const context=loginContext(window.location.href);
    setReady(true);setCanPasskey(passkeySupported(window)&&typeof supabase.auth.signInWithPasskey==="function");
    setBusy("");setError(context.googleError?"No se pudo entrar con Google. Selecciona el mismo correo verificado de tu cuenta de Ganker Games, o entra con tu contraseña.":"");
    async function check(){
      if(!active||inProgress||work.current||document.visibilityState==="hidden")return;
      if(!context.resume){setStatus("signed-out");return;}
      inProgress=true;
      const result=await savedSessionState(supabase.auth);
      inProgress=false;
      if(!active||work.current)return;
      if(result==="signed-in")window.location.replace(context.next);
      else setStatus(result);
    }
    function onPageShow(event){
      if(event.persisted&&!work.current)setBusy("");
      void check();
    }
    void check();
    window.addEventListener("pageshow",onPageShow);
    window.addEventListener("online",check);
    document.addEventListener("visibilitychange",check);
    return ()=>{
      active=false;
      window.removeEventListener("pageshow",onPageShow);
      window.removeEventListener("online",check);
      document.removeEventListener("visibilitychange",check);
      work.current?.abort();work.current=null;
    };
  },[mode,supabase,tryAgain]);

  async function signIn(kind){
    if(work.current)return;
    const controller=new AbortController();
    const {next}=loginContext(window.location.href);
    work.current=controller;setBusy(kind);setError("");
    let navigating=false;
    try{
      if(kind==="google"){
        const {data,error:failure}=await supabase.auth.signInWithOAuth({provider:"google",options:{
          redirectTo:googleRedirect(window.location.origin),queryParams:{prompt:"select_account"},skipBrowserRedirect:true,
        }});
        if(failure||!data?.url)throw failure??new Error("google");
        if(controller.signal.aborted)return;
        window.location.assign(data.url);navigating=true;
      }else{
        const {data,error:failure}=await supabase.auth.signInWithPasskey({options:{signal:controller.signal}});
        if(failure||!data?.session)throw failure??new Error("passkey");
        if(controller.signal.aborted)return;
        window.location.replace(next);navigating=true;
      }
    }catch(cause){
      if(!controller.signal.aborted)setError(kind==="google"?"No se pudo abrir Google. Puedes entrar con tu contraseña.":passkeyIssues[passkeyErrorKey(cause)]??passkeyIssues.unavailable);
    }finally{
      if(work.current===controller){work.current=null;if(!navigating)setBusy("");}
    }
  }

  if(mode!=="login"||!ready)return null;
  return <div className={styles.loginAccess}>
    {status==="checking"&&<p role="status" className={styles.caption}>Comprobando si ya tienes una sesión…</p>}
    {status==="retry"&&<p className={styles.caption}>No se pudo comprobar la sesión. <button className={styles.linkButton} type="button" onClick={()=>{setStatus("checking");poke(n=>n+1);}}>Reintentar</button></p>}
    {(googleOn||passkeysOn&&canPasskey)&&<div className={styles.loginButtons}>
      {googleOn&&<button type="button" className={styles.google} disabled={!!busy} onClick={()=>signIn("google")}>
        <svg aria-hidden="true" viewBox="0 0 48 48" width="19" height="19">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.21 9.2 3.59l6.85-6.85C35.89 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.23 5.47-4.74 7.16l7.73 6C44.44 38 46.98 31.85 46.98 24.55z"/>
          <path fill="#FBBC05" d="M10.53 28.59A14.41 14.41 0 0 1 9.75 24c0-1.6.27-3.13.76-4.59l-7.98-6.19A24 24 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19z"/>
          <path fill="#34A853" d="M24 48c6.48 0 11.92-2.13 15.89-5.81l-7.73-6c-2.15 1.46-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.9l-7.98 6.19C6.5 42.62 14.61 48 24 48z"/>
        </svg>
        {busy==="google"?"Abriendo Google…":"Continuar con Google"}
      </button>}
      {passkeysOn&&canPasskey&&<button type="button" className={styles.button} disabled={!!busy} onClick={()=>signIn("passkey")}>{busy==="passkey"?"Esperando confirmación…":"Entrar con huella o llave de acceso"}</button>}
    </div>}
    {error&&<p role="alert" className={styles.error}>{error}</p>}
  </div>;
}
