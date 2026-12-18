export const browserKey="gkg-island-browser-v1",playingKey="gkg-island-active-play-v1";
export const gameLeaseMs=75_000;
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const windowProof="gkg-window-lock-v1";
const visitLock=visit=>"gkg-island-visit:"+visit;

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

export function updateGameLease(storage,visit,now=Date.now(),managed=false){
  if(typeof visit!=="string"||!uuid.test(visit))return;
  try{storage.setItem(playingKey,JSON.stringify({visit,at:now,...(managed?{proof:windowProof}:{})}));}catch{}
}

export function clearGameLease(storage,visit){
  try{if(JSON.parse(storage.getItem(playingKey))?.visit===visit)storage.removeItem(playingKey);}catch{}
}

export function trackGameWindow(locks,visit){
  if(!locks?.request||typeof visit!=="string"||!uuid.test(visit))return Promise.resolve(null);
  return new Promise(resolve=>{
    try{
      void locks.request(visitLock(visit),{ifAvailable:true},lock=>{
        if(!lock){resolve(null);return;}
        // The browser releases this when the document is destroyed, even if
        // the closing request never makes it to the network.
        return new Promise(release=>resolve(()=>release()));
      }).catch(()=>resolve(null));
    }catch{resolve(null);}
  });
}

export const canCheckGameWindow=(lease,locks)=>lease?.proof===windowProof&&typeof locks?.request==="function";
export const gameLeaveFinished=status=>status==="left"||status==="closed";

export async function recoverClosedGame(storage,locks,release){
  const lease=readGameLease(storage);
  if(!canCheckGameWindow(lease,locks))return false;
  try{
    return await locks.request(visitLock(lease.visit),{ifAvailable:true},async lock=>{
      // No forced takeover: an open (including backgrounded) game still
      // holds its own lock. Never recover a visit from an older client.
      if(!lock||readGameLease(storage)?.visit!==lease.visit)return false;
      if(!gameLeaveFinished(await release(lease.visit)))return false;
      clearGameLease(storage,lease.visit);
      return true;
    });
  }catch{return false;}
}

export function keepaliveGameLeave({url,key,token,visit},request=(...args)=>fetch(...args)){
  if(!url||!key||!token||typeof visit!=="string"||!uuid.test(visit))return null;
  let endpoint;
  try{
    const project=new URL(url);
    if(!["http:","https:"].includes(project.protocol)||project.username||project.password||project.search||project.hash)return null;
    endpoint=new URL("rest/v1/rpc/ganker_island_visit",project.href.replace(/\/?$/,"/"));
  }catch{return null;}
  try{
    return Promise.resolve(request(endpoint.href,{
      method:"POST",keepalive:true,credentials:"omit",redirect:"error",
      headers:{"Content-Type":"application/json",apikey:key,Authorization:`Bearer ${token}`},
      body:JSON.stringify({p_action:"leave",p_visit:visit}),
    })).then(async res=>res.ok&&gameLeaveFinished((await res.json())?.status)).catch(()=>false);
  }catch{return null;}
}
