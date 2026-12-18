import { useId,useState } from "react";
import { islandText } from "./islandSettings.mjs";
import { wardrobeLabel } from "./wardrobeLanguage.mjs";
import styles from "./island.module.css";

const palettes={
  skin:[["Porcelana","#f7d4bc"],["Arena","#eeb68f"],["Durazno","#efa876"],["Miel","#c98b60"],
    ["Canela","#ad714f"],["Cobre","#985b42"],["Caoba","#734332"],["Ébano","#513328"]],
  hair:[["Negro","#23212d"],["Chocolate","#66402c"],["Castaño","#986c51"],["Cobrizo","#a9583a"],
    ["Rubio","#ddbc7e"],["Plata","#d7d4df"],["Vino","#853752"],["Lavanda","#9b86c0"]],
  fabric:[["Marfil","#f1e9dc"],["Negro","#27222e"],["Azul","#719cc8"],["Rosa","#d989a4"],
    ["Cacao","#765443"],["Salvia","#788a6c"],["Vino","#8d4058"],["Lavanda","#a38ac4"]],
  face:[["Malva","#a980b7"],["Rosa","#d5798c"],["Mora","#bd4966"],["Cereza","#9a354b"],
    ["Terracota","#b2705b"],["Durazno","#eca38b"],["Champán","#f1c9ac"],["Ciruela","#69516f"]],
  metal:[["Oro","#e6c477"],["Plata","#c9d4de"],["Cobre","#ba7958"],["Oro rosa","#cf9a97"],
    ["Perla","#eee6df"],["Grafito","#4b4653"],["Esmeralda","#58a492"],["Zafiro","#5985bd"]],
};
const toHsl=(hex)=>{
  const [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
  const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
  if(!d)return [0,0,l*100];
  const h=max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4;
  return [((h*60+360)%360),d/(1-Math.abs(2*l-1))*100,l*100];
};
const toHex=([h,s,l])=>{
  const a=(s/100)*Math.min(l/100,1-l/100);
  const rgb=(n)=>{
    const k=(n+h/30)%12;
    const v=l/100-a*Math.max(-1,Math.min(k-3,9-k,1));
    return Math.round(255*v).toString(16).padStart(2,"0");
  };
  return "#"+rgb(0)+rgb(8)+rgb(4);
};

export default function WardrobeColor({label,value,onChange,onReset,palette="fabric",expanded,onToggle,language="es"}){
  const t=islandText(language);
  const id=useId();
  const [mix,setMix]=useState(null);
  const hsl=mix?.hex===value?mix.hsl:toHsl(value);
  function choose(hex,next){
    setMix(next?{hex,hsl:next}:null);
    if(hex!==value)onChange(hex);
  }
  return <div className={styles.liveColor}>
    <button type="button" className={styles.liveColorToggle} aria-controls={id} aria-expanded={expanded} onClick={onToggle}>
      <span>{label}</span><span className={styles.liveColorSample} style={{backgroundColor:value}} aria-hidden="true"/>
    </button>
    {onReset&&<button type="button" className={styles.liveColorReset} title={t("Restaurar color original","Restore original color")}
      aria-label={t(`Restaurar color de ${label}`,`Restore color for ${label}`)} onClick={onReset}>↺</button>}
    <div className={styles.liveColorPanel} id={id} hidden={!expanded}>
      <div className={styles.quickColors} role="group" aria-label={t(`Colores de ${label}`,`Colors for ${label}`)}>
        {palettes[palette].map(([name,hex])=>{
          const tone=wardrobeLabel(language,name);
          return <button key={hex} type="button" style={{backgroundColor:hex}}
            aria-label={`${label}: ${tone}`} title={tone} aria-pressed={hex===value} onClick={()=>choose(hex)}/>;
        })}
      </div>
      <details className={styles.customColor}>
        <summary>{t("Ajuste fino","Fine-tune")}</summary>
        {[t("Tono","Hue"),t("Intensidad","Saturation"),t("Luz","Lightness")].map((name,i)=><label key={i}>{name}
          <input aria-label={`${label}: ${name}`} type="range" min="0" max={i===0?359:100}
            value={Math.min(i===0?359:100,Math.round(hsl[i]))}
            onChange={event=>{
              const next=[...hsl];
              next[i]=Number(event.target.value);
              choose(toHex(next),next);
            }}/>
        </label>)}
      </details>
    </div>
  </div>;
}
