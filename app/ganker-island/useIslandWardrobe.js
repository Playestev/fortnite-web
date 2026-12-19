import {useCallback,useEffect,useRef,useState} from "react";
import {cleanWardrobe,defaultWardrobe} from "./wardrobe.mjs";
import {avatarStorageKey,cachedAvatar,closetRequest,openAccountCloset,pendingAvatarKey} from "./islandCloset.mjs";

export default function useIslandWardrobe(supabase,myId){
  const key=avatarStorageKey(myId),avatarLive=useRef(defaultWardrobe),account=useRef(myId);
  const [avatar,setAvatar]=useState(defaultWardrobe),[syncStatus,setSyncStatus]=useState("");
  const queue=useRef(Promise.resolve()),load=useRef(null),revision=useRef(0);
  account.current=myId;
  const apply=useCallback(look=>{avatarLive.current=look;setAvatar(look);},[]);
  const storage=()=>{try{return window.localStorage;}catch{return null;}};
  const queueSave=useCallback((id,look)=>{
    const local=storage();
    try{local?.setItem(pendingAvatarKey(id),JSON.stringify(look));}catch{}
    const job=queue.current.catch(()=>{}).then(async()=>{
      if(account.current!==id)return;
      const saved=await closetRequest(supabase,"equip",{look});
      if(account.current!==id)return;
      if(saved?.status==="ok"){
        try{if(local?.getItem(pendingAvatarKey(id))===JSON.stringify(look))local.removeItem(pendingAvatarKey(id));}catch{}
        setSyncStatus("");
      }else setSyncStatus("local");
    });
    queue.current=job;
    return job;
  },[supabase]);
  useEffect(()=>{
    const local=storage(),initial=cachedAvatar(local,key)??cachedAvatar(local,avatarStorageKey())??defaultWardrobe;
    apply(initial);setSyncStatus("");
    if(!myId)return;
    let live=true;
    const refresh=()=>{
      if(load.current?.id===myId)return load.current.promise;
      const version=revision.current;
      const promise=(async()=>{
        const pending=cachedAvatar(local,pendingAvatarKey(myId));
        if(pending)await queueSave(myId,pending);
        const data=await openAccountCloset(supabase,local,myId);
        if(!live||account.current!==myId||data?.status!=="ok")return;
        const unsynced=cachedAvatar(local,pendingAvatarKey(myId));
        if(version!==revision.current||unsynced)return;
        const current=data.look??data.legacyLook;
        if(current){
          const look=cleanWardrobe(current);apply(look);
          try{local?.setItem(key,JSON.stringify(look));}catch{}
        }
      })().finally(()=>{if(load.current?.promise===promise)load.current=null;});
      load.current={id:myId,promise};
      return promise;
    };
    void refresh();
    window.addEventListener("focus",refresh);window.addEventListener("online",refresh);
    return ()=>{live=false;if(load.current?.id===myId)load.current=null;window.removeEventListener("focus",refresh);window.removeEventListener("online",refresh);};
  },[myId,key,supabase,apply,queueSave]);
  const save=useCallback(next=>{
    const look=cleanWardrobe(next);revision.current++;apply(look);
    try{storage()?.setItem(key,JSON.stringify(look));}catch{}
    if(myId)void queueSave(myId,look);
  },[myId,key,apply,queueSave]);
  return {avatar,avatarKey:key,avatarLive,save,syncStatus,waitForWardrobe:()=>load.current?.promise};
}
