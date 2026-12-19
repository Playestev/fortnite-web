import { useCallback,useEffect,useRef,useState } from "react";
import { lockIslandLandscape } from "./islandOrientation.mjs";

export default function useIslandDisplay(){
  const surface=useRef(null),pending=useRef(false);
  const [display,setDisplay]=useState("window");
  const [rotation,setRotation]=useState("auto");

  useEffect(()=>{
    const sync=()=>{
      const active=surface.current&&document.fullscreenElement===surface.current;
      setDisplay(current=>active?"native":current==="native"?"window":current);
      if(!active)setRotation(current=>current==="locked"?"auto":current);
    };
    document.addEventListener("fullscreenchange",sync);
    return ()=>document.removeEventListener("fullscreenchange",sync);
  },[]);

  useEffect(()=>{
    if(display!=="expanded")return;
    const exit=(e)=>{if(e.key==="Escape"&&!e.defaultPrevented)setDisplay("window");};
    window.addEventListener("keydown",exit);
    return ()=>window.removeEventListener("keydown",exit);
  },[display]);

  const enterDisplay=useCallback(async(fallbackOnly=false)=>{
    const target=surface.current;
    if(!target||pending.current)return;
    if(document.fullscreenElement===target){setDisplay("native");return;}
    if(fallbackOnly){setDisplay("expanded");return;}
    pending.current=true;
    try{
      // Call from the original tap, before changing routes or awaiting data.
      try{await target.requestFullscreen?.();}catch{}
      if(surface.current===target)setDisplay(document.fullscreenElement===target?"native":"expanded");
    }finally{pending.current=false;}
  },[]);

  const exitDisplay=useCallback(async()=>{
    try{window.screen?.orientation?.unlock?.();}catch{}
    setRotation("auto");
    if(surface.current&&document.fullscreenElement===surface.current){
      try{await document.exitFullscreen();}catch{return;}
    }
    setDisplay("window");
  },[]);

  function toggleDisplay(){return display==="window"?enterDisplay():exitDisplay();}
  async function toggleLandscape(){
    if(rotation==="locked"){
      try{window.screen?.orientation?.unlock?.();}catch{}
      setRotation("auto");return;
    }
    if(display!=="native")await enterDisplay();
    setRotation(await lockIslandLandscape(window.screen)?"locked":"rotate");
  }

  return {surface,display,toggleDisplay,enterDisplay,exitDisplay,toggleLandscape,rotation};
}
