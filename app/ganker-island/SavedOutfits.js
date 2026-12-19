import { memo,useEffect,useId,useRef,useState } from "react";
import KnightAvatar from "./KnightAvatar";
import { OUTFIT_LIMIT,emptyOutfitSlots,outfitStorageKey,readOutfitSlots,removeOutfit,storeOutfit } from "./savedOutfits.mjs";
import { islandText } from "./islandSettings.mjs";
import { cacheClosetOutfits,closetRequest,openAccountCloset } from "./islandCloset.mjs";
import styles from "./island.module.css";

const OutfitPreview=memo(KnightAvatar);
const loadError="No se pudo abrir el guardado en este navegador.";

export default function SavedOutfits({accountId,supabase,draft,onUse,language="es",panelId}){
  const t=islandText(language);
  const [slots,setSlots]=useState(null),[notice,setNotice]=useState(""),[pending,setPending]=useState(null);
  const [busy,setBusy]=useState(false),[online,setOnline]=useState(false);
  const key=outfitStorageKey(accountId),id=useId();
  const connected=Boolean(accountId&&supabase),current=useRef(null),version=useRef(0);
  useEffect(()=>{
    let live=true,turn=0;
    const refresh=async()=>{
      const seq=++turn,revision=version.current;
      try{
        setSlots(readOutfitSlots(window.localStorage,key));
        setNotice(message=>message===loadError?"":message);
      }catch{setSlots(null);setNotice(loadError);}
      if(!connected)return;
      const data=await openAccountCloset(supabase,window.localStorage,accountId);
      if(!live||seq!==turn||current.current||revision!==version.current)return;
      const next=cacheClosetOutfits(window.localStorage,accountId,data);
      setOnline(Boolean(next));if(next)setSlots(next);
    };
    refresh();
    const handleStorage=(event)=>{
      if(event.key!==null&&event.key!==key)return;
      setPending(null);
      refresh();
    };
    const resume=()=>{if(!current.current)void refresh();};
    window.addEventListener("storage",handleStorage);window.addEventListener("online",resume);window.addEventListener("focus",resume);
    return ()=>{live=false;current.current=null;window.removeEventListener("storage",handleStorage);window.removeEventListener("online",resume);window.removeEventListener("focus",resume);};
  },[key,connected,accountId,supabase]);

  async function changeRemote(action,look,slot){
    if(current.current)return null;
    const operation={};current.current=operation;version.current++;setBusy(true);
    try{
      const data=await closetRequest(supabase,action,{look,slot});
      if(current.current!==operation)return null;
      const next=cacheClosetOutfits(window.localStorage,accountId,data);
      if(next){setSlots(next);setOnline(true);}
      else setOnline(false);
      return data;
    }finally{if(current.current===operation){current.current=null;setBusy(false);}}
  }

  const save=async()=>{
    if(connected){
      const data=await changeRemote("save",draft);
      setNotice(data?.status==="ok"?`Outfit ${data.slot+1} ${t("guardado en tu cuenta.","saved to your account.")}`:
        data?.status==="full"?t("No hay espacios libres.","No open slots."):t("No se pudo guardar en tu cuenta. Revisa la conexión.","Couldn't save to your account. Check the connection."));
      return;
    }
    try{
      const result=storeOutfit(window.localStorage,key,draft);
      setSlots(result.slots);
      setNotice(result.index<0?t("No hay espacios libres.","No open slots."):`Outfit ${result.index+1} ${t("guardado.","saved.")}`);
    }catch{setNotice(t("No se pudo guardar. Tu personaje sigue intacto.","Couldn't save the outfit. Your character is unchanged."));}
  };
  const wear=(look,index)=>{
    onUse(look);
    setPending(null);
    setNotice(`Outfit ${index+1} ${t("puesto.","applied.")}`);
  };
  const confirm=async()=>{
    if(pending.type==="wear"){
      wear(pending.look,pending.index);
      return;
    }
    if(connected){
      const data=await changeRemote("remove",pending.look,pending.index);
      setNotice(data?.status==="ok"?`Outfit ${pending.index+1} ${t("eliminado.","removed.")}`:data?.status==="changed"?
        t("Ese espacio cambió. Revisa los guardados.","That slot changed. Check your saved outfits."):t("No se pudo quitar de tu cuenta.","Couldn't remove it from your account."));
      setPending(null);return;
    }
    try{
      const result=removeOutfit(window.localStorage,key,pending.index,pending.look);
      setSlots(result.slots);
      setNotice(result.removed?`Outfit ${pending.index+1} ${t("eliminado.","removed.")}`:
        t("Ese espacio cambió. Revisa los outfits guardados.","That slot changed. Check your saved outfits."));
    }catch{setNotice(t("No se pudo quitar el outfit.","Couldn't remove the outfit."));}
    setPending(null);
  };

  const count=slots?.filter(Boolean).length??0,full=count===OUTFIT_LIMIT;
  return <aside className={styles.savedOutfitsRail} aria-labelledby={id} id={panelId}>
    <div className={styles.savedOutfitsTitle}>
      <h2 id={id}>{t("Outfits Favoritos","Favorite Outfits")}</h2><span aria-label={t(`${count} de ${OUTFIT_LIMIT} espacios usados`,`${count} of ${OUTFIT_LIMIT} slots used`)}>{count}/{OUTFIT_LIMIT}</span>
    </div>
    <button type="button" className={styles.saveOutfitButton} disabled={!slots||!draft.body||full||Boolean(pending)||busy} onClick={save}>
      {t("+ Guardar outfit actual","+ Save current outfit")}
    </button>
    <p className={styles.outfitNotice} role="status">{notice===loadError?t(loadError,"Couldn't open saved outfits in this browser."):
      notice||(full?t("Quita uno para liberar un espacio.","Remove an outfit to free a slot."):
      draft.body?connected?(online?t("Se guardan en tu cuenta, en celular y PC.","Saved to your account on mobile and PC."):
        t("Conectando con tus guardados de la cuenta…","Connecting to your account's saved outfits…")):t("Se guardan en este navegador.","Saved in this browser."):
        t("Elige un personaje para guardar.","Choose a character to save."))}</p>
    {pending&&<div className={styles.outfitConfirm} role="group" aria-label={t("Confirmar cambio de outfit","Confirm outfit change")}>
      <p>{pending.type==="wear"?
        t(`El outfit ${pending.index+1} usa un personaje ${pending.look.body===2?"de mujer":"de hombre"}. También se cambiará el personaje.`,
          `Outfit ${pending.index+1} uses a ${pending.look.body===2?"female":"male"} character and will change your character too.`):
        t(`¿Quitar el outfit ${pending.index+1} de tus guardados?`,`Remove outfit ${pending.index+1} from your saved outfits?`)}</p>
      <div>
        <button type="button" onClick={()=>setPending(null)}>{t("Cancelar","Cancel")}</button>
        <button type="button" disabled={busy} onClick={confirm}>{pending.type==="wear"?t("Aplicar outfit","Apply outfit"):t("Sí, quitar","Yes, remove")}</button>
      </div>
    </div>}
    <ol className={styles.outfitSlots} aria-label={t("Espacios de guardado","Outfit slots")}>
      {(slots??emptyOutfitSlots()).map((look,index)=><li className={styles.outfitSlot} data-empty={!look} key={index}>
        {look?<>
          <div className={styles.savedOutfitThumb}><OutfitPreview look={look} yaw={.92} preview/></div>
          <div>
            <strong>Outfit {index+1}</strong>
            <div className={styles.outfitSlotActions}>
              <button type="button" aria-label={`${t("Usar outfit","Wear outfit")} ${index+1}`} onClick={()=>{
                if(draft.body&&draft.body!==look.body)setPending({type:"wear",index,look});
                else wear(look,index);
              }}>{t("Usar","Wear")}</button>
              <button type="button" aria-label={`${t("Quitar outfit","Remove outfit")} ${index+1}`}
                onClick={()=>setPending({type:"remove",index,look})}>{t("Quitar","Remove")}</button>
            </div>
          </div>
        </>:<>
          <span className={styles.savedOutfitEmpty} aria-hidden="true">{index+1}</span>
          <span>{t("Espacio","Slot")} {index+1}<small>{t("Vacío","Empty")}</small></span>
        </>}
      </li>)}
    </ol>
  </aside>;
}
