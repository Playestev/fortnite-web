import { memo,useEffect,useId,useMemo,useRef,useState } from "react";
import { clampOrbit,createOrbitFrames,createOrbitQueue,orbitStart,wrapOrbit } from "./editorOrbit.mjs";
import { islandText } from "./islandSettings.mjs";
import { makeKnight,projectKnight } from "./knightModel.mjs";
import { pixelHeight,pixelWidth,rasterKnight } from "./knightPixels.mjs";
import styles from "./island.module.css";

export default memo(function CharacterOrbit({look,language="es"}){
  const t=islandText(language),id=useId();
  const canvas=useRef(null),range=useRef(null),value=useRef(orbitStart),drag=useRef(null);
  const [degrees,setDegrees]=useState(orbitStart);
  const [dragging,setDragging]=useState(false);
  const model=useMemo(()=>makeKnight(look),[look]);
  const frames=useMemo(()=>createOrbitFrames(degree=>
    rasterKnight(projectKnight(model,degree*Math.PI/180,.20,false))),[model]);
  const motion=useMemo(()=>createOrbitQueue(fn=>requestAnimationFrame(fn),frame=>cancelAnimationFrame(frame),setDegrees),[]);

  useEffect(()=>()=>motion.clear(),[motion]);
  const pixels=useMemo(()=>frames(degrees),[frames,degrees]);
  useEffect(()=>{
    const ctx=canvas.current?.getContext("2d");
    if(ctx)ctx.putImageData(new ImageData(pixels,pixelWidth,pixelHeight),0,0);
  },[pixels]);

  function change(next,fromRange=false){
    const number=clampOrbit(next);
    if(value.current===number)return;
    value.current=number;
    // Keep the thumb native and responsive; React only paints the last turn
    // in each animation frame.
    if(!fromRange&&range.current)range.current.value=String(number);
    motion.set(number);
  }
  const stop=()=>{drag.current=null;setDragging(false);};
  const views=[
    [0,t("Frente","Front")],[90,t("Perfil izq.","Left side")],
    [180,t("Espalda","Back")],[270,t("Perfil der.","Right side")],
  ];
  return <figure className={styles.editorAvatar} aria-label={t("Vista previa del personaje","Character preview")}>
    <div className={styles.orbitViews} role="group" aria-label={t("Vistas del personaje","Character views")}>
      {views.map(([degree,label])=><button key={degree} type="button"
        aria-pressed={wrapOrbit(degrees)===degree} onClick={()=>change(degree)}>{label}</button>)}
    </div>
    <div className={styles.avatarOrbit} data-dragging={dragging||undefined}
      onPointerDown={event=>{
        if(!event.isPrimary||event.button!==0)return;
        drag.current={id:event.pointerId,x:event.clientX,angle:value.current};
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
      }}
      onPointerMove={event=>{
        const start=drag.current;
        if(start?.id===event.pointerId)change(wrapOrbit(start.angle+(event.clientX-start.x)*.9));
      }}
      onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}>
      <div className={styles.avatarPreviewBox}><canvas ref={canvas} width={pixelWidth} height={pixelHeight} aria-hidden="true"/></div>
    </div>
    <div className={styles.orbitControls} style={{"--orbit-progress":`${degrees/3.6}%`}}>
      <label htmlFor={id}><span>{t("Giro del personaje","Character rotation")}</span><span aria-hidden="true">{degrees}°</span></label>
      <input id={id} ref={range} type="range" min="0" max="360" step="1" defaultValue={orbitStart}
        aria-valuetext={t(`${degrees} grados`,`${degrees} degrees`)} onChange={e=>change(e.target.valueAsNumber,true)}/>
    </div>
    <figcaption>{t("Arrastra el personaje para girarlo.","Drag the character to turn it.")}</figcaption>
  </figure>;
});
