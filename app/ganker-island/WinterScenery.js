import styles from "./island.module.css";

const flakes=Array.from({length:27},(_,i)=>({
  "--flake-x":`${(i*31.337+3)%100}%`,
  "--flake-size":`${i%6===0?5:i%3===0?3:2}px`,
  "--flake-time":`${9+i%7*2}s`,
  "--flake-delay":`${-(i*3.7%16)}s`,
}));

export default function WinterScenery({snow}){
  return <>
    <div className={styles.winterBackdrop} aria-hidden="true"/>
    {snow&&<div className={styles.winterSnow} aria-hidden="true">
      {flakes.map((flake,i)=><span key={i} style={flake}/>)}
    </div>}
  </>;
}
