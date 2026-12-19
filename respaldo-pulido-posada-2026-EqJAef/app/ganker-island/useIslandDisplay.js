import { useCallback,useEffect,useRef,useState } from "react";

export default function useIslandDisplay(){
  const surface=useRef(null),pending=useRef(false);
  const [display,setDisplay]=useState("window");

  useEffect(()=>{
    const sync=()=>{
      const active=surface.current&&document.fullscreenElement===surface.current;
      setDisplay(current=>active?"native":current==="native"?"window":current);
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
    if(surface.current&&document.fullscreenElement===surface.current){
      try{await document.exitFullscreen();}catch{return;}
    }
    setDisplay("window");
  },[]);

  function toggleDisplay(){return display==="window"?enterDisplay():exitDisplay();}

  return {surface,display,toggleDisplay,enterDisplay,exitDisplay};
}
