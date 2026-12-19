import { useEffect,useRef,useState } from "react";
import IslandSettings from "./IslandSettings";
import IslandProfileLink from "./IslandProfileLink";
import KnightAvatar from "./KnightAvatar";
import WinterScenery from "./WinterScenery";
import { islandText } from "./islandSettings.mjs";
import { canCheckGameWindow,islandStorage,readGameLease } from "./islandSession.mjs";
import styles from "./island.module.css";

const welcomeLook={wardrobe:2,body:1,h:100,hs:2,ct:"v",cp:"denim",cf:"sh-canvas",tc:"#385a49",cm:1};

export default function IslandStart({account,avatar,settings,greet,onEdit,onMobilePlay,mobile,music}){
  const [menu,setMenu]=useState(false),[waving,setWaving]=useState(true),[blockedPlay,setBlockedPlay]=useState(false);
  const timer=useRef(null),settingsButton=useRef(null),gameWindow=useRef(null),restoreFocus=useRef(false);
  const t=islandText(settings.ui.language);
  const musicLabel=music?.playing?t("Pausar música","Pause music"):t("Activar música","Play music");
  const welcome=t("¡Bienvenido a Ganker Island!","Welcome to Ganker Island!");
  useEffect(()=>{
    timer.current=setTimeout(()=>setWaving(false),2400);
    return ()=>clearTimeout(timer.current);
  },[]);
  useEffect(()=>{if(!menu&&restoreFocus.current){restoreFocus.current=false;settingsButton.current?.focus({preventScroll:true});}},[menu]);

  function sayHello(){
    clearTimeout(timer.current);
    setWaving(true);
    timer.current=setTimeout(()=>setWaving(false),2500);
    greet(welcome);
  }
  function closeMenu(){
    restoreFocus.current=true;
    setMenu(false);
  }
  function openGame(event){
    if(event.button!==0)return;
    settings.play("tap",true);
    event.preventDefault();
    setBlockedPlay(false);
    if(gameWindow.current&&!gameWindow.current.closed){gameWindow.current.focus();return;}
    const lease=readGameLease(islandStorage());
    // A tracked record may belong to a window that has already closed. The
    // actual entry checks the browser's lock and the server before joining.
    if(lease&&!canCheckGameWindow(lease,navigator.locks)){setBlockedPlay(true);return;}
    if(mobile||window.matchMedia("(pointer: coarse)").matches){music?.resume();onMobilePlay();return;}
    music?.pause();
    // Tag only the desktop popup so returning to the title can close it.
    const url=event.currentTarget.href;
    let next;
    try{next=window.open("about:blank","_blank","popup,width=1080,height=770,resizable=yes");}catch{}
    if(!next){window.location.assign(url);return;}
    const popupURL=new URL(url);popupURL.searchParams.set("ventana","1");
    next.opener=null;
    next.location.replace(popupURL.href);
    gameWindow.current=next;
    next.focus();
  }
  return <section className={styles.islandStart} aria-labelledby="island-main-title">
    <div className={styles.winterStage} inert={menu||undefined}>
      <WinterScenery snow={settings.ui.snow}/>
      <nav className={styles.winterToolbar} aria-label={t("Navegación de la isla","Island navigation")}>
        <IslandProfileLink language={settings.ui.language}/>
        <div className={styles.winterToolbarActions}>
          <button ref={settingsButton} type="button" className={styles.winterSettingsButton}
            aria-label={t("Configuración","Settings")} title={t("Configuración","Settings")}
            onClick={()=>{settings.play("tap",true);setMenu(true);}}
            aria-expanded={menu} aria-controls={menu?"winter-settings":undefined}>
            <span aria-hidden="true">⚙</span> <span>{t("Configuración","Settings")}</span>
          </button>
          <button type="button" className={styles.winterMusicButton} aria-label={musicLabel} title={musicLabel} aria-pressed={music?.playing} onClick={music?.toggle}>
            <span aria-hidden="true">♪</span> <span>{musicLabel}</span>
          </button>
        </div>
      </nav>
      <div className={styles.winterTitle}>
        <p>GANKER GAMES</p>
        <h1 id="island-main-title">Ganker Island</h1>
        <small>Beta 1</small>
      </div>
      <button type="button" className={styles.winterGreeting} aria-label={t("Escuchar o repetir el saludo","Hear or replay the greeting")}
        aria-describedby="island-welcome-message"
        onClick={sayHello}>
        <span id="island-welcome-message" className={styles.winterSpeech}>{welcome}</span>
        <span className={styles.winterAvatar}>
          <KnightAvatar look={avatar.body?avatar:welcomeLook} yaw={.10} preview waving={waving} talking={waving}/>
        </span>
      </button>
      <div className={styles.winterActions}>
        {account===null
          ?<a className={styles.startLink} href="/login">{t("Iniciar sesión para jugar","Sign in to play")}</a>
          :account===undefined?<button className={styles.startButton} type="button" disabled>{t("Empezar","Play")}</button>
            :<a className={styles.startLink} href="/ganker-island/jugar" target="_blank" rel="noopener noreferrer" onClick={openGame}>
              {t("Empezar","Play")}
            </a>}
        <button type="button" className={styles.editAvatarButton} disabled={account===undefined}
          onClick={()=>{settings.play("tap",true);onEdit();}}>
          {t("Editar personaje","Edit character")}
        </button>
        {blockedPlay&&<small className={styles.startLease} role="status">{t("Ya hay una partida abierta en este navegador. Regresa a esa ventana o ciérrala para empezar otra.","A game is already open in this browser. Return to it or close it before starting another.")}</small>}
      </div>
    </div>
    {menu&&<IslandSettings id="winter-settings" settings={settings} onClose={closeMenu}/>}
  </section>;
}
