import { useEffect,useId,useRef,useState } from "react";
import { controlLabels,defaultControls,englishControlLabels,keyLabel,normalizeKey,rebind,validControlKey } from "./islandControls.mjs";
import { islandText } from "./islandSettings.mjs";
import { MIN_CAMERA_DISTANCE,MAX_CAMERA_DISTANCE } from "./perspective.mjs";
import { defaultIslandTheme } from "./islandTheme.mjs";
import { GkgCloseIcon,GkgSessionIcon } from "../_components/GkgIcons";
import styles from "./island.module.css";

function StageOrganizer({t,players,supabase,visit}){
  const [target,setTarget]=useState(""),[busy,setBusy]=useState(false),[status,setStatus]=useState("");
  const peer=players.find(p=>p.user_id===target);
  async function change(grant){
    if(!peer||busy||!visit||!supabase)return;
    setBusy(true);setStatus("");
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),5500);
    try{
      const {data,error}=await supabase.rpc("ganker_island_stage_admin",{p_visit:visit,p_target:peer.user_id,p_grant:grant}).abortSignal(controller.signal);
      if(error||data?.status!=="ok")throw Error("stage role");
      setStatus(grant?t(`Acceso de administrador para ${peer.nickname}.`,`Administrator access granted to ${peer.nickname}.`):
        t(`Se retiró el acceso de ${peer.nickname}.`,`Access removed for ${peer.nickname}.`));
    }catch{setStatus(t("No se pudo cambiar el acceso. Comprueba que sigue en la sala.","Could not change access. Check that they are still in the room."));}
    finally{clearTimeout(timeout);setBusy(false);}
  }
  return <div className={styles.touchSetting}>
    <h3>{t("Acceso al escenario","Stage access")}</h3>
    <label>{t("Jugador en esta sala","Player in this room")}<select value={peer?target:""} disabled={busy} onChange={e=>{setTarget(e.currentTarget.value);setStatus("");}}>
      <option value="">{t("Selecciona a alguien","Select a player")}</option>
      {players.map(p=><option key={p.user_id} value={p.user_id}>{p.nickname}</option>)}
    </select></label>
    <div className={styles.settingsActions}>
      <button type="button" disabled={!peer||busy} onClick={()=>void change(true)}>{t("Hacer administrador","Make administrator")}</button>
      <button type="button" disabled={!peer||busy} onClick={()=>void change(false)}>{t("Quitar acceso","Remove access")}</button>
    </div>
    {status&&<p role="status">{status}</p>}
  </div>;
}

export default function IslandSettings({id,settings,onClose,screen,onEditTouch,orientation,discord,onReturnHome,stageOrganizer,initialPane="game",onPane}){
  const {ui,updateUI,mode,setMode,bindings,setBindings,play}=settings;
  const t=islandText(ui.language),title=useId(),closeButton=useRef(null);
  const [pane,setPane]=useState(initialPane),[capture,setCapture]=useState(null),[invalid,setInvalid]=useState(false);
  useEffect(()=>{closeButton.current?.focus({preventScroll:true});},[]);
  const labels=ui.language==="en"?englishControlLabels:controlLabels;
  const colors={chat:t("Fondo del chat","Chat background"),menu:t("Fondo de Ajustes","Settings background"),button:t("Botones","Buttons"),text:t("Texto","Text")};
  function handleKeys(e){
    if(e.code==="Escape"){
      e.preventDefault();
      e.stopPropagation();
      if(capture){setCapture(null);setInvalid(false);}else onClose();
      return;
    }
    if(e.key==="Tab"){
      const buttons=[...e.currentTarget.querySelectorAll("button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href]")];
      if(buttons.length&&(e.shiftKey&&e.target===buttons[0]||!e.shiftKey&&e.target===buttons.at(-1))){
        e.preventDefault();
        (e.shiftKey?buttons.at(-1):buttons[0]).focus();
      }
      return;
    }
    if(!capture||e.metaKey||e.ctrlKey||e.altKey)return;
    e.preventDefault();
    const code=normalizeKey(e.code);
    if(!validControlKey(code)){setInvalid(true);return;}
    setBindings(rebind(bindings,capture,code));
    setCapture(null);
    setInvalid(false);
  }
  return <div className={styles.gameMenuOverlay} onClick={(e)=>{if(e.currentTarget===e.target)onClose();}}>
    <aside id={id} className={styles.gameMenu} role="dialog" aria-modal="true" aria-labelledby={title} onKeyDown={handleKeys}>
      <header>
        <h2 id={title}>{t("Configuración","Settings")}</h2>
        <div className={styles.settingsHeaderActions}>
          {onReturnHome&&<button type="button" className={styles.signOutButton} onClick={onReturnHome}>
            <GkgSessionIcon size={23} accent="color-mix(in srgb, var(--island-button,#259757) 58%, #153a2a)"/>{t("Volver al inicio","Return to title")}
          </button>}
          <button type="button" ref={closeButton} onClick={onClose} aria-label={t("Cerrar configuración","Close settings")}><GkgCloseIcon size={25}/></button>
        </div>
      </header>
      <div className={styles.settingsTabs} role="group" aria-label={t("Secciones de configuración","Settings categories")}>
        {[
          ["game",t("Juego","Game")],["controls",t("Controles","Controls")],["sound",t("Sonido","Sound")],["colors",t("Colores","Colors")],["language",t("Idioma","Language")],
        ].map(([value,label])=><button key={value} type="button" aria-pressed={pane===value} onClick={()=>{
          setPane(value);onPane?.(value);setCapture(null);setInvalid(false);play("tap",true);
        }}>{label}</button>)}
      </div>
      {pane==="game"&&<div className={styles.settingsPane}>
        {stageOrganizer&&<StageOrganizer {...stageOrganizer} t={t}/>}
        {screen&&<div className={styles.displaySetting}>
          <span>{t("Modo de pantalla","Display mode")} · {screen.mode==="window"?t("Ventana","Windowed"):
            screen.mode==="native"?t("Pantalla completa","Fullscreen"):t("Vista ampliada","Expanded view")}</span>
          <button type="button" onClick={screen.toggle}>{screen.mode==="window"?t("Pantalla completa","Fullscreen"):t("Volver a modo ventana","Return to windowed mode")}</button>
          {onEditTouch&&screen.landscape&&<button type="button" onClick={()=>void screen.landscape()}>{screen.rotation==="locked"?
            t("Volver al giro automático","Restore automatic rotation"):t("Poner en horizontal","Play in landscape")}</button>}
          {onEditTouch&&orientation==="portrait"&&<p role={screen.rotation==="rotate"?"status":undefined}>{screen.rotation==="rotate"?
            t("Gira el celular de lado y activa la rotación automática si está bloqueada.","Turn your phone sideways and enable auto-rotate if it is locked."):
            t("Gira el celular para jugar en horizontal.","Rotate your phone to play in landscape.")}</p>}
        </div>}
        <label>{t("Cámara","Camera")}<select value={mode} onChange={e=>setMode(e.target.value)}>
          <option value="third">{t("Tercera persona","Third person")}</option>
          <option value="first">{t("Primera persona","First person")}</option>
          <option value="auto">{t("Automática","Automatic")}</option>
        </select></label>
        {mode!=="first"&&<label>{t("Distancia en tercera persona","Third-person distance")}
          <input type="range" min={MIN_CAMERA_DISTANCE} max={MAX_CAMERA_DISTANCE} step=".01"
            value={ui.cameraDistance} onChange={e=>updateUI({cameraDistance:Number(e.target.value)})}/>
          <span className={styles.rangeEnds}><span>{t("Cerca","Near")}</span><span>{t("Lejos","Far")}</span></span>
        </label>}
        <label className={styles.settingsCheck}>
          <input type="checkbox" checked={ui.snow} onChange={e=>updateUI({snow:e.target.checked})}/>
          {t("Nevada en el inicio","Snowfall on the title screen")}
        </label>
        {discord&&<a className={styles.discordSetting} href={discord} target="_blank" rel="noopener noreferrer">Discord</a>}
      </div>}
      {pane==="controls"&&<div className={styles.settingsPane}>
        {onEditTouch&&<div className={styles.touchSetting}>
          <h3>{t("Controles táctiles","Touch controls")}</h3>
          <p>{t("Arrastra el pad y los botones para acomodarlos. Se guarda un acomodo diferente en vertical y horizontal.","Drag the pad and buttons into place. Portrait and landscape layouts are saved separately.")}</p>
          <button type="button" onClick={onEditTouch}>
            {orientation==="landscape"?t("Acomodar controles · horizontal","Arrange controls · landscape"):t("Acomodar controles · vertical","Arrange controls · portrait")}
          </button>
        </div>}
        <h3>{t("Teclado","Keyboard")}</h3>
        <p>{t("Selecciona una acción y presiona la tecla que quieras usar.","Select an action, then press the key you want to use.")}</p>
        <ul>{Object.entries(labels).map(([action,label])=><li key={action}>
          <span>{label}</span>
          <button type="button" aria-pressed={capture===action} aria-label={t("Cambiar tecla: ","Change key: ")+label}
            onClick={()=>{setInvalid(false);setCapture(capture===action?null:action);}}>
            {capture===action?t("Presiona una tecla…","Press a key…"):keyLabel(bindings[action],ui.language)}
          </button>
        </li>)}</ul>
        {invalid&&<p role="status">{t("Elige una letra, número, flecha, Espacio o Shift.","Choose a letter, number, arrow key, Space or Shift.")}</p>}
        <button type="button" onClick={()=>{setBindings({...defaultControls});setCapture(null);setInvalid(false);}}>
          {t("Restablecer controles","Reset controls")}
        </button>
      </div>}
      {pane==="sound"&&<div className={styles.settingsPane}>
        <label className={styles.settingsCheck}>
          <input type="checkbox" checked={ui.muted} onChange={e=>updateUI({muted:e.target.checked})}/>
          {t("Silenciar la isla","Mute the island")}
        </label>
        <label className={styles.settingsCheck}>
          <input type="checkbox" checked={ui.footsteps} onChange={e=>updateUI({footsteps:e.target.checked})}/>
          {t("Sonido de pasos","Footstep sounds")}
        </label>
        <label>{t("Volumen","Volume")} · {ui.volume}%
          <input type="range" min="0" max="100" value={ui.volume} onChange={e=>updateUI({volume:Number(e.target.value)})}/>
        </label>
        <label className={styles.settingsCheck}>
          <input type="checkbox" checked={ui.titleMusic} onChange={e=>updateUI({titleMusic:e.target.checked})}/>
          {t("Música del inicio y del pergamino","Title and welcome-letter music")}
        </label>
        <button type="button" disabled={ui.muted||!ui.volume} onClick={()=>play("entrance",true)}>
          {t("Probar sonido","Test sound")}
        </button>
      </div>}
      {pane==="colors"&&<div className={styles.settingsPane}>
        <p>{t("Los cambios se ven al instante. Si un texto pierde contraste, se ajusta automáticamente.","Changes are live. Text contrast is adjusted automatically when needed.")}</p>
        {Object.entries(colors).map(([key,label])=><label key={key} className={styles.themeColor}>
          <span>{label}</span>
          <input type="color" value={ui.theme[key]} onChange={e=>{
            const value=e.target.value;
            updateUI(previous=>({theme:{...previous.theme,[key]:value}}));
          }}/>
        </label>)}
        <div className={styles.themeSample}>{t("Vista previa del chat","Chat preview")} <span>🎄</span></div>
        <button type="button" onClick={()=>updateUI({theme:defaultIslandTheme})}>{t("Restablecer colores","Reset colors")}</button>
      </div>}
      {pane==="language"&&<div className={styles.settingsPane}>
        <p>{t("Elige el idioma de Ganker Island.","Choose your language for Ganker Island.")}</p>
        <div className={styles.languageButtons} role="group" aria-label={t("Idioma","Language")}>
          <button type="button" lang="es" aria-pressed={ui.language==="es"} onClick={()=>updateUI({language:"es"})}>Español</button>
          <button type="button" lang="en" aria-pressed={ui.language==="en"} onClick={()=>updateUI({language:"en"})}>English</button>
        </div>
      </div>}
      <small>{t("Tus ajustes se guardan en este navegador.","Your settings are saved in this browser.")}</small>
    </aside>
  </div>;
}
