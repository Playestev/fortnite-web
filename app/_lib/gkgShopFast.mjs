const SHOP_DAY_MS=86_400_000;
export const shopCycle=when=>Math.floor(when/SHOP_DAY_MS);
export const readNow=()=>Date.now();

export function canShowShopSnapshot(snapshot,language,now=readNow()){
  return Boolean(Array.isArray(snapshot?.items)&&snapshot.items.length&&snapshot.language===language&&Number.isFinite(snapshot.at)&&snapshot.at<=now+5000&&
    shopCycle(snapshot.at)===shopCycle(now));
}

// This cache is only for browsing the public catalogue. Checkout continues
// to call the live price provider. Keep at most one pending fetch per locale.
export function createShopDisplayCache(load,{now=readNow,ttl=35_000}={}){
  const byLanguage=new Map();
  return async language=>{
    language=language==="en"?"en":"es-419";
    const at=now(),day=shopCycle(at),old=byLanguage.get(language);
    if(old?.day===day){
      if(old.promise)return old.promise;
      if(old.value&&at-old.savedAt<ttl)return old.value;
    }
    const entry={day,promise:null,savedAt:0,value:null};
    entry.promise=Promise.resolve().then(()=>load(language)).then(items=>{
      if(!Array.isArray(items)||!items.length)throw Error("catalog");
      entry.savedAt=now();entry.value={items,at};entry.promise=null;
      return entry.value;
    }).catch(error=>{if(byLanguage.get(language)===entry)byLanguage.delete(language);throw error;});
    byLanguage.set(language,entry);
    return entry.promise;
  };
}

export function displayCacheSeconds(snapshotAt,now=readNow()){
  if(shopCycle(snapshotAt)!==shopCycle(now))return 0;
  return Math.max(0,Math.min(35, Math.floor(((shopCycle(now)+1)*SHOP_DAY_MS-now)/1000)-1));
}

export async function requestShopJson(url,signal,timeout=9500){
  const request=new AbortController();
  const abort=()=>request.abort();
  if(signal?.aborted)abort();
  else signal?.addEventListener("abort",abort,{once:true});
  const timer=setTimeout(abort,timeout);
  try{
    const response=await fetch(url,{signal:request.signal});
    const data=await response.json().catch(()=>null);
    return {status:response.status,ok:response.ok,data};
  }catch{return {status:0,ok:false,data:null};}
  finally{clearTimeout(timer);signal?.removeEventListener("abort",abort);}
}
