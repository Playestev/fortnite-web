import { useCallback,useEffect,useRef,useState } from "react";

export default function useLobbyMusic(ui,updateUI,enabled){
  const audio=useRef(null),allowed=useRef(false);
  const [playing,setPlaying]=useState(false);
  allowed.current=enabled&&ui.titleMusic&&!ui.muted&&ui.volume>0;
  const pause=useCallback(()=>audio.current?.pause(),[]);
  const resume=useCallback(()=>{
    if(allowed.current&&!document.hidden&&document.hasFocus?.()!==false)void audio.current?.play()?.catch(()=>{});
  },[]);
  useEffect(()=>{
    if(audio.current)audio.current.volume=ui.volume/100;
    if(allowed.current)resume();else pause();
  },[enabled,ui.titleMusic,ui.muted,ui.volume,resume,pause]);
  useEffect(()=>{
    const element=audio.current;
    const visibility=()=>{if(document.hidden)pause();else resume();};
    window.addEventListener("blur",pause);
    window.addEventListener("focus",resume);
    document.addEventListener("visibilitychange",visibility);
    return ()=>{
      element?.pause();
      window.removeEventListener("blur",pause);
      window.removeEventListener("focus",resume);
      document.removeEventListener("visibilitychange",visibility);
    };
  },[pause,resume]);
  function toggle(){
    if(!enabled||!audio.current)return;
    if(!audio.current.paused){pause();updateUI({titleMusic:false});return;}
    const volume=ui.volume||55;
    audio.current.volume=volume/100;
    updateUI({titleMusic:true,muted:false,volume});
    void audio.current.play()?.catch(()=>{});
  }
  return {playing,pause,resume,toggle,audioProps:{ref:audio,onPlaying:()=>setPlaying(true),onPause:()=>setPlaying(false),onError:()=>setPlaying(false)}};
}
