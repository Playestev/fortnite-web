export const messageLimit=180;
export const islandEmojis=["😀","😂","🥹","🥰","😎","🤩","😅","🤔","😮","😢","😡","🙌","👏","👋","🫶","🤝","❤️","💚","✨","🎉","🎵","🎄","🎅","🎁","⛄","❄️","⭐","🦌","🔔","☕","🐱","🐶","🐢","🎮","🏝️","👍","👀","💬","🔥","💯"];

const wellFormed=(s)=>s.toWellFormed?s.toWellFormed():s;
export function addChatEmoji(value,emoji,from,to,limit=messageLimit){
  if(!islandEmojis.includes(emoji))return null;
  const start=Math.max(0,Math.min(value.length,from??value.length));
  const end=Math.max(start,Math.min(value.length,to??start));
  const before=value.slice(0,start),after=value.slice(end);
  const result=before+emoji+after;
  if(result.length>limit||wellFormed(result)!==result)return null;
  return {value:result,caret:start+emoji.length};
}

export function appendIslandChat(previous,incoming){
  const rows=new Map(previous.map(item=>[item.message_nonce??`${item.user_id}:${item.message_at}`,item]));
  let changed=false;
  for(const item of incoming){
    if(typeof item.message!=="string"||!item.message||!item.message_at)continue;
    const id=item.message_nonce??`${item.user_id}:${item.message_at}`;
    if(rows.has(id))continue;
    rows.set(id,item);changed=true;
  }
  if(!changed)return previous;
  return [...rows.values()].sort((a,b)=>Date.parse(a.message_at)-Date.parse(b.message_at)).slice(-40);
}

export function visibleIslandSpeech(player,clock){
  if(!player?.message||!player.message_at)return "";
  const age=clock-Date.parse(player.message_at);
  return Number.isFinite(age)&&age<Math.min(16000,6400+player.message.length*52)?player.message:"";
}

export function chatWait(seconds){
  const secs=Math.max(0,Math.ceil(seconds));
  if(secs>=3600)return `${Math.floor(secs/3600)} h ${Math.floor(secs%3600/60)} min`;
  if(secs>=60)return `${Math.floor(secs/60)}:${String(secs%60).padStart(2,"0")}`;
  return `${secs} s`;
}
