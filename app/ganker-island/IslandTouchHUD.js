import { useEffect,useRef,useState } from "react";
import { cleanPadScale,defaultTouchLayout,neutralStick,placeTouchControl,readStick,touchIds } from "./islandTouch.mjs";
import styles from "./island.module.css";

const glyph={
  jump:<path d="M12 17V3m-5 5 5-5 5 5M5 21h14"/>,
  crouch:<path d="m6 8 6 6 6-6m-12 6 6 6 6-6"/>,
  run:<path d="m4 6 6 6-6 6m8-12 6 6-6 6"/>,
  interact:<><circle cx="8" cy="12" r="4"/><path d="M12 12h9m-4 0v3m3-3v2"/></>,
};
const keyboardMoves={ArrowLeft:[-.045,0],ArrowRight:[.045,0],ArrowUp:[0,-.055],ArrowDown:[0,.055]};

export default function IslandTouchHUD({layout,orientation,editing,t,onMove,onStick,onAction,running,crouching,canInteract}){
  const area=useRef(null),pointer=useRef(null);
  const [knob,setKnob]=useState(neutralStick);

  function release(e){
    if(pointer.current?.pointerId!==e.pointerId)return;
    const active=pointer.current;
    pointer.current=null;
    if(active.kind==="pad"){
      onStick(neutralStick);
      setKnob(neutralStick);
    }
  }
  useEffect(()=>{
    const cancel=()=>{
      pointer.current=null;
      onStick(neutralStick);
      setKnob(neutralStick);
    };
    window.addEventListener("blur",cancel);
    document.addEventListener("visibilitychange",cancel);
    return ()=>{
      window.removeEventListener("blur",cancel);
      document.removeEventListener("visibilitychange",cancel);
      onStick(neutralStick);
    };
  },[onStick]);

  function applyPointer(e,active){
    if(active.kind==="layout"){
      if(!area.current)return;
      onMove(active.id,placeTouchControl(e.clientX-active.offsetX,e.clientY-active.offsetY,area.current.getBoundingClientRect(),active.rect));
      return;
    }
    const rect=e.currentTarget.getBoundingClientRect();
    const data=readStick(e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2,rect.width*.32);
    onStick(data.motion);
    setKnob(data.offset);
  }
  function begin(id,e){
    if(e.pointerType==="mouse"&&e.button!==0)return;
    if(!editing&&id!=="pad"){
      // A second finger must work even while the primary finger is on the pad.
      e.preventDefault();
      onAction(id);
      return;
    }
    if(pointer.current)return;
    if(!editing)e.preventDefault();
    const rect=e.currentTarget.getBoundingClientRect();
    const active={id,kind:editing?"layout":"pad",pointerId:e.pointerId,rect,
      offsetX:e.clientX-rect.left-rect.width/2,offsetY:e.clientY-rect.top-rect.height/2};
    pointer.current=active;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if(!editing)applyPointer(e,active);
  }
  const names={pad:t("Pad de movimiento","Movement pad"),jump:t("Saltar","Jump"),crouch:t("Agacharse","Crouch"),run:t("Correr","Run"),interact:t("Interactuar","Interact")};
  return <div ref={area} className={styles.touchArea} data-editing={editing||undefined} role="group"
    aria-label={editing?t("Acomodo de controles táctiles","Touch controls layout"):t("Controles táctiles","Touch controls")}>
    {touchIds.map(id=>{
      const [x,y]=layout[id],pad=id==="pad";
      const pressed=id==="run"?running:id==="crouch"?crouching:undefined;
      const defaults=defaultTouchLayout[orientation]?.[id];
      const atDefault=defaults?.[0]===x&&defaults[1]===y;
      const inward="calc(100% - var(--control-radius) - var(--action-size) - 7px)";
      const pointX=atDefault&&(id==="crouch"||id==="interact")?inward:x*100+"%";
      const pointY=atDefault?(id==="run"||id==="interact"?inward:"100%"):y*100+"%";
      return <button key={id} type="button" className={pad?styles.touchPadStick:styles.touchAction}
        disabled={id==="interact"&&!editing&&!canInteract} data-interact={id==="interact"||undefined}
        aria-label={editing?t("Mover ","Move ")+names[id]:names[id]} aria-pressed={editing?undefined:pressed}
        tabIndex={editing||!pad?0:-1} style={{"--control-x":pointX,"--control-y":pointY,...(pad?{"--pad-scale":cleanPadScale(layout.padScale)}:{})}}
        onPointerDown={e=>begin(id,e)} onPointerMove={e=>{
          const active=pointer.current;
          if(active?.pointerId===e.pointerId)applyPointer(e,active);
        }} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
        onKeyDown={e=>{
          if(!editing||!keyboardMoves[e.key]||!area.current)return;
          e.preventDefault();
          const [dx,dy]=keyboardMoves[e.key];
          const bounds=area.current.getBoundingClientRect(), rect=e.currentTarget.getBoundingClientRect();
          onMove(id,placeTouchControl(rect.left+rect.width/2+dx*bounds.width,rect.top+rect.height/2+dy*bounds.height,bounds,rect));
        }} onClick={e=>{if(!editing&&!pad&&e.detail===0)onAction(id);}}>
        {pad?<>
          <svg className={styles.padGuide} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="m28 12 4-4 4 4m-8 40 4 4 4-4M12 28l-4 4 4 4m40-8 4 4-4 4"/>
            <circle cx="32" cy="32" r="21" strokeDasharray="1 3" opacity=".5"/>
          </svg>
          <span className={styles.padKnob} aria-hidden="true" style={{left:50+knob[0]*28+"%",top:50+knob[1]*28+"%"}}/>
        </>:<>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{glyph[id]}</svg>
          <span aria-hidden="true">{id==="crouch"?t("Agachar","Crouch"):id==="interact"?t("Usar","Use"):names[id]}</span>
        </>}
      </button>;
    })}
  </div>;
}
