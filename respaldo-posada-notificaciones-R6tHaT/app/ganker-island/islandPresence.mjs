export const DROWSY_AFTER=5*60_000;
export const EXIT_AFTER=10*60_000;
export const ROOM_HEARTBEAT=8_000;
export const LEGACY_TIMEOUT=45_000;

export function idleStage(lastInput,now){
  const age=Number.isFinite(lastInput)?Math.max(0,now-lastInput):0;
  return age>=EXIT_AFTER?"expired":age>=DROWSY_AFTER?"drowsy":"active";
}

export function playerInRoom(row,room,serverNow){
  if(!row||row.room!==room||row.in_room===false)return false;
  const activity=Date.parse(row.activity_at),seen=Date.parse(row.last_seen);
  return Number.isFinite(activity)?idleStage(activity,serverNow)!=="expired":Number.isFinite(seen)&&serverNow-seen<LEGACY_TIMEOUT;
}

export function playerIdle(row,serverNow){
  const activity=Date.parse(row?.activity_at);
  return Number.isFinite(activity)&&idleStage(activity,serverNow)==="drowsy";
}

export function mergeRoster(previous,rows,realtimeAt,asOf=null){
  const next=asOf===null?{...previous}:{};
  if(asOf!==null){
    for(const [id,row] of Object.entries(previous))if((realtimeAt.get(id)??0)>asOf)next[id]=row;
  }
  for(const row of rows){
    const before=next[row.user_id];
    if(!before||Date.parse(row.last_seen)>=Date.parse(before.last_seen))next[row.user_id]=row;
  }
  return next;
}

export const missingIslandRPC=error=>error?.code==="PGRST202"||error?.code==="42883";
