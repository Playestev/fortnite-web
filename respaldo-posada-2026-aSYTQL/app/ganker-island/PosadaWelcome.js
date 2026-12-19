import { useEffect,useId,useRef,useState } from "react";
import IslandSettings from "./IslandSettings";
import IslandProfileLink from "./IslandProfileLink";
import WinterScenery from "./WinterScenery";
import { islandText } from "./islandSettings.mjs";
import styles from "./island.module.css";

export default function PosadaWelcome({settings,screen,mobile,joining,issue,onEnter,onReturnHome,onReturnToProfile,music}){
  const {ui}=settings;
  const t=islandText(ui.language),titleId=useId(),menuId=useId(),scene=useRef(null),gear=useRef(null),returnFocus=useRef(false);
  const [menu,setMenu]=useState(false);
  const [page,setPage]=useState(0);
  useEffect(()=>{scene.current?.focus();},[]);
  useEffect(()=>{if(!menu&&returnFocus.current){returnFocus.current=false;gear.current?.focus({preventScroll:true});}},[menu]);
  const title=t("¡Bienvenidos a la primera Posada Navideña 2026!","Welcome to our first Christmas Posada in 2026!");
  const messages=[
    t("Querida comunidad: esta Navidad les deseamos lo mejor del mundo. Que la vida siempre los trate bonito, que reciban muchos regalos y que nunca les falte un abrazo cuando lo necesiten.",
      "Dear community, this Christmas we wish you all the best in the world. May life always be kind to you, may you receive plenty of gifts, and may there always be a hug when you need one."),
    t("Que disfruten estas fiestas con su familia y la gente que quieren, entre risas y momentos que valga la pena recordar. Gracias por hacer de Ganker Island un lugar donde da gusto encontrarnos.",
      "May you enjoy the holidays with family and the people you love, sharing laughter and moments worth remembering. Thank you for making Ganker Island a place where it feels good to come together."),
  ];
  const closing=<>
    <p className={styles.posadaWish}>{t("¡Feliz Navidad!","Merry Christmas!")}</p>
    <footer className={styles.posadaSignature}>
      <span>{t("Con cariño,","With love,")}</span>
      <strong>{t("El equipo de administradores y Ganker Games","The admin team and Ganker Games")}</strong>
    </footer>
  </>;

  return <section ref={scene} tabIndex={-1} className={styles.posadaScene} data-compact={mobile||undefined} aria-labelledby={titleId}>
    <WinterScenery snow={ui.snow}/>
    <div className={styles.posadaToolbar} inert={menu||undefined}>
      <div className={styles.posadaToolbarActions}>
        <button ref={gear} type="button" className={styles.introGear} aria-label={t("Ajustes","Settings")}
          aria-expanded={menu} aria-controls={menu?menuId:undefined} onClick={()=>{settings.play("tap",true);setMenu(true);}}>⚙</button>
        <button type="button" className={styles.posadaHome} onClick={music?.toggle} aria-pressed={music?.playing}
          aria-label={music?.playing?t("Pausar música","Pause music"):t("Activar música","Play music")}>♪</button>
        <IslandProfileLink language={ui.language} compact={mobile} disabled={joining} onLeave={onReturnToProfile}/>
      </div>
      <button type="button" className={styles.posadaSkip} onClick={onEnter} disabled={joining}>
        {t("Saltar","Skip")} <span aria-hidden="true">→</span>
      </button>
    </div>
    <div className={styles.posadaEntry} inert={menu||undefined}>
      <article className={styles.posadaScroll} aria-labelledby={titleId} aria-live={mobile?"polite":undefined}>
        <p className={styles.posadaDate}>{t("Navidad 2026","Christmas 2026")}</p>
        <h1 id={titleId}>{!mobile||page===0?title:page===1?t("Que estas fiestas te abracen","May the holidays warm your heart"):t("Para nuestra comunidad","To our community")}</h1>
        <div className={styles.posadaDivider} aria-hidden="true"><span>✦</span></div>
        {mobile?(page<2?<p>{messages[page]}</p>:closing):<>{messages.map((message,i)=><p key={i}>{message}</p>)}{closing}</>}
      </article>
      <div className={styles.posadaActions} aria-busy={joining}>
        {issue&&<p role="alert">{issue}</p>}
        {mobile&&<span className={styles.posadaPage} aria-label={t("Página ","Page ")+(page+1)+t(" de 3"," of 3")}>{page+1} / 3</span>}
        <div className={styles.posadaSteps}>
          {mobile&&page>0&&<button type="button" className={styles.posadaSkip} disabled={joining} onClick={()=>setPage(p=>p-1)}>{t("Anterior","Previous")}</button>}
          {mobile&&page<2?<button type="button" className={styles.posadaEnter} disabled={joining} onClick={()=>{music?.resume();setPage(p=>p+1);}}>{t("Siguiente","Next")}</button>:
            <button type="button" className={styles.posadaEnter} onClick={onEnter} disabled={joining}>
              {joining?t("Entrando…","Joining…"):t("Entrar a la posada","Enter the Posada")}
            </button>}
        </div>
      </div>
    </div>
    {menu&&<IslandSettings id={menuId} settings={settings} screen={screen} onReturnHome={onReturnHome} onClose={()=>{
      returnFocus.current=true;
      setMenu(false);
    }}/>}
  </section>;
}
