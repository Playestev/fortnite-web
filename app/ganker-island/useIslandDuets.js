import {useCallback,useEffect,useRef,useState} from "react";
import {pairKinds,validGameId} from "./islandEmotes.mjs";

const empty={pairs:[],pending:[],available:false};

export default function useIslandDuets(supabase,user,room,entered,sampledRoom=false){
  const [state,setState]=useState(empty),[notice,setNotice]=useState(null),[busy,setBusy]=useState(false);
  const scope=useRef(null),readNow=useRef(null),command=useRef(null);
  const lastState=useRef(empty),ignored=useRef(new Set()),sampled=useRef(sampledRoom);
  sampled.current=sampledRoom;
  lastState.current=state;

  useEffect(()=>{
    setState(empty);setBusy(false);setNotice(null);command.current=null;ignored.current.clear();
    if(!entered||!user)return;
    const context={user,room};scope.current=context;
    let reading=false,queued=false,latest=0,lastRequest=0;
    async function read(){
      if(document.hidden||scope.current!==context)return;
      if(reading){queued=true;return;}
      if(Date.now()-lastRequest<130)return;
      reading=true;
      const before=Date.now();lastRequest=before;
      const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),2400);
      try{
        const {data,error}=await supabase.rpc("ganker_island_duets").abortSignal(abort.signal);
        if(scope.current!==context)return;
        if(error)throw error;
        latest=Date.now();
        const server=Date.parse(data?.at), skew=Number.isFinite(server)?server-(before+Date.now())/2:0;
        const pairs=(Array.isArray(data?.pairs)?data.pairs:[]).filter(p=>!ignored.current.has(p.id)&&validGameId(p.id)&&validGameId(p.leader)&&validGameId(p.follower)&&pairKinds.has(p.kind))
          .map(p=>({...p,started:Date.parse(p.at)-skew,expires:Date.parse(p.until)-skew}));
        const pending=(Array.isArray(data?.pending)?data.pending:[]).filter(p=>!ignored.current.has(p.id)&&validGameId(p.id)&&pairKinds.has(p.kind))
          .map(p=>({...p,expires:Date.parse(p.until)-skew}));
        setState({pairs,pending,available:true});
      }catch{
        if(scope.current===context&&Date.now()-latest>3000)setState(empty);
      }finally{
        clearTimeout(timer);reading=false;
        if(queued){queued=false;void read();}
      }
    }
    readNow.current=read;
    void read();
    const timer=setInterval(()=>{if(!sampled.current||Date.now()-lastRequest>=1650)void read();},600);
    document.addEventListener("visibilitychange",read);
    window.addEventListener("focus",read);
    return ()=>{
      if(scope.current===context)scope.current=null;
      readNow.current=null;clearInterval(timer);
      document.removeEventListener("visibilitychange",read);window.removeEventListener("focus",read);
    };
  },[supabase,user,room,entered]);

  const refresh=useCallback(()=>{void readNow.current?.();},[]);

  const send=useCallback(async(p_command,{target,kind,id}={})=>{
    const context=scope.current;
    if(!context||command.current&&p_command!=="stop")return false;
    const task={};command.current=task;setBusy(true);setNotice(null);
    if(p_command==="stop"){
      const mine=item=>item.leader===context.user||item.follower===context.user;
      for(const item of [...lastState.current.pairs.filter(mine),...lastState.current.pending])ignored.current.add(item.id);
      setState(prev=>({...prev,pending:[],pairs:prev.pairs.filter(item=>!mine(item))}));
    }
    try{
      const {data,error}=await supabase.rpc("ganker_island_pair",{p_command,p_other:target??null,p_kind:kind??null,p_id:id??null});
      if(scope.current!==context||command.current!==task)return false;
      if(error)throw error;
      const status=data?.status;
      const ok=["asked","accepted","declined","stopped"].includes(status);
      if(!ok)setNotice(status??"error");
      else if(status==="asked")setNotice("asked");
      if(ok&&p_command!=="ask")setState(prev=>({...prev,pending:prev.pending.filter(item=>item.id!==id),
        pairs:p_command==="stop"?prev.pairs.filter(item=>item.leader!==context.user&&item.follower!==context.user):prev.pairs}));
      void readNow.current?.();
      return ok;
    }catch{
      if(scope.current===context)setNotice("error");
      return false;
    }finally{
      if(command.current===task){command.current=null;setBusy(false);}
    }
  },[supabase]);

  return {...state,notice,busy,send,refresh};
}
