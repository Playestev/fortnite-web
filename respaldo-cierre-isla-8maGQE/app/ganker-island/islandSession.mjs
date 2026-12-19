export const browserKey="gkg-island-browser-v1",playingKey="gkg-island-active-play-v1";
export const gameLeaseMs=75_000;
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function getIslandBrowser(storage,makeId){
  let current;
  try{current=storage?.getItem(browserKey);}catch{}
  if(typeof current==="string"&&uuid.test(current))return current;
  const fresh=makeId();
  try{storage?.setItem(browserKey,fresh);}catch{}
  return fresh;
}

export function islandStorage(){try{return window.localStorage;}catch{return null;}}

export function readGameLease(storage,now=Date.now()){
  try{
    const state=JSON.parse(storage.getItem(playingKey));
    return typeof state?.visit==="string"&&uuid.test(state.visit)&&Number.isFinite(state.at)&&state.at<=now+1000&&state.at>now-gameLeaseMs?state:null;
  }catch{return null;}
}

export function updateGameLease(storage,visit,now=Date.now()){
  if(typeof visit!=="string"||!uuid.test(visit))return;
  try{storage.setItem(playingKey,JSON.stringify({visit,at:now}));}catch{}
}

export function clearGameLease(storage,visit){
  try{if(JSON.parse(storage.getItem(playingKey))?.visit===visit)storage.removeItem(playingKey);}catch{}
}
