"use client";

import Link from "next/link";
import {useEffect,useId,useRef} from "react";
import {Gamepad2} from "lucide-react";
import {GkgCloseIcon} from "./GkgIcons";
import {islandPlayPath,openIslandFromMenu} from "../_lib/gkgIslandEntry.mjs";
import styles from "./GkgTileDrawer.module.css";

export function GkgNavigationTile({href,icon:Icon,label,active=false,onClick}){
  const content=<><span className={styles.symbol} aria-hidden="true">{Icon&&<Icon size={24}/>}</span><span>{label}</span></>;
  const base={className:styles.tile,"aria-current":active?"page":undefined,onClick};
  return href?<Link href={href} {...base}>{content}</Link>:<button type="button" {...base}>{content}</button>;
}

export function GkgIslandMenuLink({onClose,compact=false}){
  const popup=useRef(null);
  return <Link href={islandPlayPath} className={`${styles.tile} ${styles.islandTile} ${compact?styles.islandInline:""}`}
    onClick={event=>{
      if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      const opened=openIslandFromMenu(window,popup.current);
      if(opened){popup.current=opened;event.preventDefault();}
      onClose?.();
    }}>
    <span className={styles.symbol} aria-hidden="true"><Gamepad2 size={compact?18:24}/></span><span>Ganker Island</span>
  </Link>;
}

export default function GkgTileDrawer({open,onClose,title,season,children,side="left",mobileOnly=false,english=false}){
  const panel=useRef(null),dismiss=useRef(null),id=useId();
  useEffect(()=>{
    if(!open)return;
    const previous=document.activeElement,dialog=panel.current,frame=requestAnimationFrame(()=>dismiss.current?.focus({preventScroll:true}));
    return ()=>{
      cancelAnimationFrame(frame);
      if(previous instanceof HTMLElement&&previous.isConnected&&(document.activeElement===document.body||dialog?.contains(document.activeElement)))previous.focus({preventScroll:true});
    };
  },[open]);
  const closeText=english?"Close menu":"Cerrar menú";
  return <div className={`${styles.layer} ${mobileOnly?styles.mobile:""}`} data-side={side} data-season={season} data-open={open||undefined} aria-hidden={!open||undefined}
    onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
    <section ref={panel} className={styles.panel} role="dialog" aria-modal="true" aria-labelledby={id} inert={!open||undefined}
      onKeyDown={e=>{
        if(e.key==="Escape"){e.preventDefault();e.stopPropagation();onClose();return;}
        if(e.key!=="Tab")return;
        const items=panel.current?.querySelectorAll("button:not([disabled]), a[href]");
        if(!items?.length)return;
        const first=items[0],last=items[items.length-1];
        if(e.shiftKey&&e.target===first||!e.shiftKey&&e.target===last){e.preventDefault();(e.shiftKey?last:first).focus();}
      }}>
      <header className={styles.header}>
        <img src="/gankergames-header-logo.png" width="48" height="48" alt=""/>
        <h2 id={id}>{title}</h2>
        <button type="button" className={styles.close} aria-label={closeText} title={closeText} ref={dismiss} onClick={onClose}>
          <GkgCloseIcon size={36}/>
        </button>
      </header>
      <nav className={styles.grid} aria-label={title}>{children}</nav>
    </section>
  </div>;
}
