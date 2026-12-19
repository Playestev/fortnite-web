import { defaultControls,restoreControls } from "./islandControls.mjs";
import { cameraMode } from "./islandMotion.mjs";
import { cleanCameraDistance,THIRD_PERSON_DISTANCE } from "./perspective.mjs";
import { cleanTouchLayout,defaultTouchLayout } from "./islandTouch.mjs";
import { cleanIslandTheme,defaultIslandTheme } from "./islandTheme.mjs";
import { cleanChatColor } from "./islandChat.mjs";

export const uiSettingsKey="gkg-island-ui-v1";
const scope=(accountId)=>accountId??"guest";
export const cameraKey=(accountId)=>"gkg-island-camera:"+scope(accountId);
export const bindingsKey=(accountId)=>"gkg-island-keys-v1:"+scope(accountId);
export const defaultIslandUI=Object.freeze({language:"es",volume:55,muted:false,snow:true,titleMusic:true,footsteps:true,wheelPage:"gestures",settingsPage:"game",chatColor:"green",cameraDistance:THIRD_PERSON_DISTANCE,touchLayout:defaultTouchLayout,theme:defaultIslandTheme});

export function cleanIslandUI(input){
  return {
    language:input?.language==="en"?"en":"es",
    volume:Number.isFinite(input?.volume)?Math.round(Math.max(0,Math.min(100,input.volume))):defaultIslandUI.volume,
    muted:input?.muted===true,
    snow:input?.snow!==false,
    titleMusic:input?.titleMusic!==false,
    footsteps:input?.footsteps!==false,
    wheelPage:input?.wheelPage==="dances"?"dances":"gestures",
    settingsPage:["game","controls","sound","colors","language"].includes(input?.settingsPage)?input.settingsPage:"game",
    chatColor:cleanChatColor(input?.chatColor),
    cameraDistance:cleanCameraDistance(input?.cameraDistance),
    touchLayout:cleanTouchLayout(input?.touchLayout),
    theme:cleanIslandTheme(input?.theme),
  };
}

const read=(storage,key)=>{try{return storage?.getItem(key)??null;}catch{return null;}};
const parse=(raw)=>{try{return JSON.parse(raw);}catch{return null;}};

export function readIslandSettings(storage,accountId){
  return {
    ui:cleanIslandUI(parse(read(storage,uiSettingsKey))),
    camera:cameraMode(read(storage,cameraKey(accountId))??read(storage,cameraKey())),
    bindings:restoreControls(parse(read(storage,bindingsKey(accountId))??read(storage,bindingsKey()))),
  };
}

export const spanish=(es)=>es;
export const english=(es,en)=>en??es;
export const islandText=(language)=>language==="en"?english:spanish;
export { defaultControls };
