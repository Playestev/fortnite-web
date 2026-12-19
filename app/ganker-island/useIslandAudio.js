import { useCallback,useEffect,useRef } from "react";

const cues={
  tap:[[557,0,.08,.12,"sine"]],
  entrance:[[392,0,.24,.21,"sine"],[523,.10,.32,.18,"triangle"],[659,.20,.48,.19,"sine"]],
  door:[[262,0,.13,.16,"triangle"],[392,.07,.23,.17,"sine"]],
  jump:[[220,0,.15,.15,"triangle"]],
  step:[[93,0,.067,.22,"triangle"],[179,.006,.043,.077,"sine"]],
  stepWood:[[106,0,.056,.216,"triangle"],[264,.012,.038,.066,"square"]],
  stepCarpet:[[72,0,.085,.20,"sine"],[158,.009,.04,.069,"triangle"]],
  pickupGift:[[536,0,.10,.12,"triangle"],[752,.075,.15,.135,"sine"]],
  pickupFood:[[316,0,.085,.16,"triangle"],[611,.054,.094,.11,"triangle"]],
  pickupMic:[[406,0,.06,.18,"sine"],[807,.048,.141,.096,"triangle"]],
  deliver:[[387,.07,.08,.14,"sine"],[526,.20,.15,.135,"triangle"],[784,.28,.20,.10,"sine"]],
  receive:[[526,0,.09,.112,"triangle"],[657,.075,.14,.118,"sine"],[950,.145,.17,.095,"sine"]],
  floorSlap:[[113,0,.071,.16,"triangle"],[270,.006,.050,.044,"square"]],
  pinataHit:[[79,.032,.12,.21,"triangle"],[251,.038,.060,.036,"square"]],
  swish:[[319,.10,.065,.049,"triangle"],[167,.15,.07,.028,"triangle"]],
  bite:[[360,.27,.042,.064,"square"],[221,.33,.058,.049,"triangle"],[165,.39,.051,.039,"triangle"]],
  sip:[[244,.29,.067,.050,"sine"],[148,.36,.099,.056,"triangle"]],
  camera:[[287,0,.050,.060,"square"],[678,.036,.035,.061,"triangle"],[190,.074,.033,.029,"square"]],
  spark:[[1160,.02,.055,.038,"sine"],[1410,.11,.043,.027,"triangle"],[880,.17,.042,.032,"sine"],[1680,.27,.049,.032,"sine"]],
  pinataBreak:[[84,.025,.15,.19,"triangle"],[344,.082,.11,.055,"sine"],[523,.13,.14,.11,"triangle"],[659,.21,.22,.12,"sine"]],
};
const level=(ui)=>ui.muted?0:ui.volume/100;

export default function useIslandAudio(ui){
  const bus=useRef(null),voice=useRef(null),latest=useRef(ui);
  latest.current=ui;
  useEffect(()=>{
    const next=level(ui);
    const current=bus.current;
    if(current)current.master.gain.setTargetAtTime(next,current.context.currentTime,.035);
    if(voice.current&&!next){
      window.speechSynthesis?.cancel();
      voice.current=null;
    }
  },[ui]);
  useEffect(()=>()=>{
    if(bus.current)void bus.current.context.close().catch(()=>{});
    if(voice.current)window.speechSynthesis?.cancel();
  },[]);

  const play=useCallback((name,activate=false)=>{
    if(!level(latest.current)||!cues[name]||latest.current.footsteps===false&&["step","stepWood","stepCarpet"].includes(name))return;
    try{
      if(!bus.current){
        if(!activate)return; // Browsers require a user gesture before sound.
        const Audio=window.AudioContext??window.webkitAudioContext;
        if(!Audio)return;
        const context=new Audio(),master=context.createGain();
        master.gain.value=level(latest.current);
        master.connect(context.destination);
        bus.current={context,master};
      }
      const {context,master}=bus.current;
      const chime=()=>{
        if(context.state!=="running"||!level(latest.current)||latest.current.footsteps===false&&["step","stepWood","stepCarpet"].includes(name))return;
        const now=context.currentTime;
        for(const [freq,delay,length,gain,type] of cues[name]){
          const oscillator=context.createOscillator(),amp=context.createGain(),t=now+delay;
          oscillator.type=type;
          oscillator.frequency.setValueAtTime(freq,t);
          if(name==="jump")oscillator.frequency.exponentialRampToValueAtTime(freq*2.1,t+length);
          amp.gain.setValueAtTime(.0001,t);
          amp.gain.exponentialRampToValueAtTime(gain,t+Math.min(.018,length*.32));
          amp.gain.exponentialRampToValueAtTime(.0001,t+length);
          oscillator.connect(amp);amp.connect(master);
          oscillator.start(t);oscillator.stop(t+length+.012);
          oscillator.onended=()=>{oscillator.disconnect();amp.disconnect();};
        }
      };
      if(context.state==="running")chime();
      else if(activate)void context.resume().then(chime).catch(()=>{});
    }catch{/* Audio support must not block the game. */}
  },[]);

  const greet=useCallback((message)=>{
    if(!level(latest.current))return;
    if(typeof window.SpeechSynthesisUtterance!=="function"||!window.speechSynthesis){
      play("entrance",true);
      return;
    }
    if(voice.current)return;
    try{
      const utterance=new window.SpeechSynthesisUtterance(message);
      utterance.lang=latest.current.language==="en"?"en-US":"es-MX";
      const voices=window.speechSynthesis.getVoices();
      const accent=utterance.lang.split("-")[0];
      const selected=voices.find(v=>v.localService&&v.lang===utterance.lang)
        ??voices.find(v=>v.localService&&v.lang.startsWith(accent));
      if(selected)utterance.voice=selected;
      utterance.volume=level(latest.current);
      utterance.rate=.93;
      utterance.onend=()=>{voice.current=null;};
      utterance.onerror=()=>{voice.current=null;};
      voice.current=utterance;
      window.speechSynthesis.speak(utterance);
    }catch{voice.current=null;play("entrance",true);}
  },[play]);
  return {play,greet};
}
