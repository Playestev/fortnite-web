export const messageLimit=180;
export const chatColors=Object.freeze([
  ["green","Verde menta","Mint green","#a9f6ac"],["gold","Dorado","Gold","#ffdb84"],
  ["aqua","Turquesa","Turquoise","#91edeb"],["pink","Rosa","Pink","#ffafdb"],
  ["lilac","Lila","Lilac","#dcc3ff"],["white","Blanco","White","#fcf3e0"],
]);
export const cleanChatColor=value=>chatColors.some(([color])=>color===value)?value:"green";
export const chatNameInk=value=>chatColors.find(([color])=>color===cleanChatColor(value))[3];
export const chatMessageKey=item=>`${item.user_id}:${Date.parse(item.message_at)}`;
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
  const rows=new Map(previous.map(item=>[chatMessageKey(item),item]));
  const nonces=new Set(previous.map(item=>item.message_nonce).filter(Boolean));
  let changed=false;
  for(const item of incoming){
    if(typeof item.message!=="string"||!item.message||!Number.isFinite(Date.parse(item.message_at)))continue;
    const id=chatMessageKey(item),same=rows.get(id);
    if(same){
      if(!same.message_nonce&&item.message_nonce){rows.set(id,{...same,message_nonce:item.message_nonce});nonces.add(item.message_nonce);changed=true;}
      continue;
    }
    if(item.message_nonce&&nonces.has(item.message_nonce))continue;
    if(item.message_nonce)nonces.add(item.message_nonce);
    rows.set(id,{...item,nameColor:cleanChatColor(item.look?.cn??item.nameColor)});changed=true;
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
