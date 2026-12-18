import { GkgProfileIcon } from "../_components/GkgIcons";
import { islandText } from "./islandSettings.mjs";
import styles from "./island.module.css";

export const islandProfilePath="/perfil";

export default function IslandProfileLink({language="es",onLeave,compact=false,disabled=false}){
  const t=islandText(language),label=t("Volver a mi perfil","Back to my profile");
  return <a href={islandProfilePath} className={styles.islandProfileLink} aria-label={label} title={label}
    data-compact={compact||undefined} aria-disabled={disabled||undefined} tabIndex={disabled?-1:undefined}
    onClick={event=>{
      if(disabled){event.preventDefault();return;}
      if(!onLeave||event.defaultPrevented||event.button!==0||event.altKey||event.metaKey||event.ctrlKey||event.shiftKey)return;
      event.preventDefault();
      onLeave();
    }}>
    <GkgProfileIcon size={16}/><span>{compact?t("Mi perfil","My profile"):label}</span>
  </a>;
}
