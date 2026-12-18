export const defaultIslandTheme=Object.freeze({chat:"#112c25",menu:"#0c221c",button:"#b0f78e",text:"#effff7"});

export function cleanIslandTheme(input){
  return Object.fromEntries(Object.entries(defaultIslandTheme).map(([name,color])=>[
    name,typeof input?.[name]==="string"&&/^#[0-9a-f]{6}$/i.test(input[name])?input[name].toLowerCase():color,
  ]));
}

function luminance(hex){
  const channels=[1,3,5].map(index=>parseInt(hex.slice(index,index+2),16)/255)
    .map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4);
  return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;
}

function readable(preferred,background){
  const a=luminance(preferred),b=luminance(background);
  if((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5)return preferred;
  return (1.05/(b+.05))>((b+.05)/.05)?"#ffffff":"#000000";
}

export function islandThemeVars(input){
  const {chat,menu,button,text}=cleanIslandTheme(input);
  return {"--island-chat":chat,"--island-menu":menu,"--island-button":button,"--island-text":text,
    "--island-chat-ink":readable(text,chat),"--island-menu-ink":readable(text,menu),"--island-button-ink":readable("#142b20",button)};
}
