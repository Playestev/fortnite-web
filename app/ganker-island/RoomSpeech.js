import {useEffect,useRef} from "react";
import styles from "./island.module.css";

export default function RoomSpeech({message,x,head}){
  const balloon=useRef(null);
  useEffect(()=>{
    const element=balloon.current;
    if(!element)return;
    const measure=()=>element.style.setProperty("--speech-height",`${element.offsetHeight}px`);
    measure();
    if(typeof ResizeObserver==="undefined")return;
    const observer=new ResizeObserver(measure);
    observer.observe(element);
    return ()=>observer.disconnect();
  },[message]);

  return <div className={styles.roomSpeech} ref={balloon} aria-hidden="true"
    style={{"--speech-x":`${x*100}%`,"--speech-head":`${head*100}%`}}>{message}</div>;
}
