export const islandPlayPath="/ganker-island/jugar";

export function isIslandMobile(win){
  return win?.navigator?.userAgentData?.mobile===true||Boolean(win?.matchMedia?.("(pointer: coarse)").matches);
}

export function openIslandFromMenu(win,previous){
  if(isIslandMobile(win))return null;
  let popup;
  try{
    if(previous&&!previous.closed){previous.focus();return previous;}
    popup=win.open("about:blank","_blank","popup,width=1080,height=770,resizable=yes");
    if(!popup)return null;
    const url=new URL(islandPlayPath,win.location.origin);
    url.searchParams.set("ventana","1");
    // Only the fixed, same-origin Posada link can load in this window.
    popup.opener=null;
    popup.location.replace(url.href);
    popup.focus();
    return popup;
  }catch{
    try{popup?.close();}catch{}
    return null;
  }
}
