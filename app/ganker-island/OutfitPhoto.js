import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import KnightAvatar from "./KnightAvatar";
import { validOutfit } from "./outfitPixels.mjs";
import styles from "./island.module.css";

const imageTypes=/^image\/(jpeg|png|webp)$/;
export default function OutfitPhoto({kind,label,value,look,onApply}){
  const [photo,setPhoto]=useState(null),[error,setError]=useState("");
  const [busy,setBusy]=useState(false),[candidate,setCandidate]=useState(null);
  const request=useRef(null),pending=useRef(0);
  useEffect(()=>()=>{pending.current++;request.current?.abort();},[]);
  async function open(event){
    const file=event.currentTarget.files?.[0];
    event.currentTarget.value="";
    if(!file)return;
    const ticket=++pending.current;
    request.current?.abort();setError("");setBusy(false);setPhoto(null);setCandidate(null);
    if(!imageTypes.test(file.type)||file.size>10*1024*1024){
      setError("Elige una foto JPG, PNG o WebP de hasta 10 MB.");return;
    }
    const url=URL.createObjectURL(file);
    setBusy(true);
    try{
      const image=new Image();
      image.src=url;await image.decode();
      if(ticket!==pending.current)return;
      const w=image.naturalWidth,h=image.naturalHeight;
      if(!w||!h||w*h>40_000_000)throw new Error();
      const canvas=document.createElement("canvas"),scale=Math.min(1,896/Math.max(w,h));
      canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
      const ctx=canvas.getContext("2d");
      ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.imageSmoothingQuality="high";
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      setPhoto(canvas.toDataURL("image/jpeg",.80));
    }catch{if(ticket===pending.current)setError("No pudimos abrir la foto. Prueba con una imagen más pequeña.");}
    finally{URL.revokeObjectURL(url);if(ticket===pending.current)setBusy(false);}
  }
  async function generate(){
    const ticket=++pending.current,controller=new AbortController();
    request.current?.abort();request.current=controller;
    setBusy(true);setError("");
    try{
      const {data}=await createClient().auth.getSession();
      if(ticket!==pending.current)return;
      if(!data.session)throw new Error("Inicia sesión para generar ropa con IA.");
      const response=await fetch("/api/ganker-island/garment",{method:"POST",signal:controller.signal,
        headers:{"Content-Type":"application/json",Authorization:"Bearer "+data.session.access_token},
        body:JSON.stringify({kind,photo})});
      const result=await response.json().catch(()=>null);
      if(!response.ok)throw new Error(result?.message||"No se pudo generar la prenda.");
      if(!validOutfit(kind,result?.texture))throw new Error("No se recibió un diseño válido.");
      if(ticket===pending.current)setCandidate(result.texture);
    }catch(e){
      if(ticket===pending.current)setError(e?.name==="AbortError"?"Se canceló la generación.":e.message||"No se pudo generar la prenda.");
    }finally{if(ticket===pending.current)setBusy(false);}
  }
  return <div className={styles.outfitPhoto}>
    <label>Foto de {label}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={open}/></label>
    {value&&<button type="button" onClick={()=>onApply(undefined)}>Quitar diseño de {label}</button>}
    {busy&&<small role="status">{photo?"Generando la prenda…":"Preparando foto…"}</small>}
    {error&&<small role="alert">{error}</small>}
    {photo&&<>
      <small>Usa una foto clara de la prenda. Al generar, una copia reducida de la foto se envía a OpenAI. La isla solo comparte el diseño pixel art.</small>
      <div className={styles.outfitSamples}>
        <figure><img src={photo} alt="Foto de referencia" width="100"/><figcaption>Referencia</figcaption></figure>
        {candidate&&<figure><div className={styles.outfitGenerated}>
          <KnightAvatar look={{...look,[kind]:candidate,...(kind==="fx"?{f:look.f||1}:{})}} yaw={kind==="fx"?.30:0} preview/>
        </div><figcaption>Prenda generada</figcaption></figure>}
      </div>
      <button type="button" disabled={busy} onClick={generate}>{candidate?"Generar otra versión":"Generar prenda con IA"}</button>
      {candidate&&<button type="button" disabled={busy} onClick={()=>{onApply(candidate);setCandidate(null);setPhoto(null);}}>Usar prenda</button>}
    </>}
  </div>;
}
