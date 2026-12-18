import { makeGarmentTexture } from "./garmentDesign.mjs";
import { womensTops,womensBottoms } from "./womensCollection.mjs";
import { newShoes } from "./footwear.mjs";
import { holidayGarment } from "./holidayWardrobe.mjs";
import { makeHolidayFabric } from "./holidayFabric.mjs";
export { womensLooks } from "./womensCollection.mjs";
export { shoeGroups } from "./footwear.mjs";
export const fashionFields={tx:"ct",px:"cp",fx:"cf"};
export const fashionColorFields={tx:["tc",1],px:["pc",2],fx:["fc",4]};
const design=(id,label,base,secondary,trim,detail,fit,pattern="solid",cut=0)=>({id,label,base,secondary,trim,detail,fit,pattern,cut,men:true});
const gothic=["1.1..1.1","111..111",".1.11.1.","111..111","..1111..","11.11.11",".111111.","..1..1.."];
// IDs are saved on the avatar. Keep existing IDs stable when adding designs.
export const fashionCatalog={
  tx:[
    {id:"over",label:"Playera oversize",cut:0,base:"#23242c",secondary:"#383944",trim:"#75747f",pattern:"solid",fit:"wide",motif:["........","...11...","..1111..",".111111.","..1111..","...11...","........","........"]},
    {id:"retro",label:"Playera deportiva retro",cut:0,base:"#1c4962",secondary:"#406b7f",trim:"#f4e4b8",pattern:"vertical"},
    {id:"rugby",label:"Playera de rayas",cut:0,base:"#183d36",secondary:"#d4ba8f",trim:"#ead8b6",pattern:"horizontal"},
    {id:"two",label:"Playera bicolor",cut:0,base:"#22222b",secondary:"#ad3941",trim:"#ecdcd3",pattern:"split"},
    {id:"crop",label:"Blusa acanalada",cut:1,base:"#7d465e",secondary:"#935b75",trim:"#ddb5c8",pattern:"vertical",women:true},
    {id:"check",label:"Blusa de cuadros",cut:1,base:"#603743",secondary:"#bc7a88",trim:"#e4c7b7",pattern:"checks",women:true},
    {...design("g","Hoodie gótico","#dad8d5","#4d4b53","#24222b","hood","wide"),motif:gothic},
    design("o","Camisa Oxford","#779dc6","#6892bc","#d9e6f2","shirt","long"),
    design("l","Chamarra clara con hoodie","#e5e5e5","#222127","#a1a2aa","hoodjacket","long"),
    design("b","Sudadera azul","#4b7899","#648eab","#a8c3d1","crew","long"),
    design("w","Chamarra de trabajo","#294760","#1e2933","#829aa7","work","long"),
    design("r","Polo roja","#c12e3a","#962732","#f0b0ab","polo","regular"),
    design("s","Saco sastre","#7f8894","#e6e7e6","#aeb7c4","blazer","long"),
    design("i","Camisa de lino","#e9dfcf","#c7bdaa","#fff6e8","shirt","long"),
    design("c","Sobrecamisa chocolate","#56382c","#e8ded0","#9b7360","open","long"),
    design("v","Chamarra varsity","#573e94","#cdc2a8","#e7b74f","varsity","long"),
    design("u","Chamarra utilitaria","#25252b","#e2e1db","#7e7f85","work","long"),
    design("a","Bomber con corbata","#bfa380","#292b39","#934e52","tie","long"),
    design("m","Chamarra biker","#252832","#12131a","#a5aab6","biker","long"),
    design("n","Biker con capucha","#22252d","#32333e","#b0b2be","hoodbiker","long"),
    design("z","Suéter gris","#77777e","#a4a3a5","#bebcc1","crew","long"),
    design("h","Camisa de manga corta","#e0e6ea","#c3cbd3","#f7f8f9","shirt","regular"),
    design("d","Chamarra de mezclilla","#356992","#929ca9","#b0c5d4","work","long","denim"),
    design("y","Camisa de verano","#9abbd2","#7ba3c0","#e7eef3","shirt","long"),
    ...womensTops,
  ],
  px:[
    {id:"denim",label:"Jeans rectos",cut:0,base:"#436283",secondary:"#87a2cb",trim:"#b6996d",pattern:"denim"},
    {id:"cargo",label:"Cargo utilitario",cut:0,base:"#505241",secondary:"#68705b",trim:"#989578",pattern:"panelled",fit:"cargo"},
    {id:"wide",label:"Pantalón wide leg",cut:0,base:"#322b34",secondary:"#514151",trim:"#856e7c",pattern:"solid",fit:"wide"},
    {id:"track",label:"Pantalón deportivo",cut:0,base:"#25242f",secondary:"#515372",trim:"#d9d6ee",pattern:"panelled"},
    {id:"plaid",label:"Vestido de cuadros",cut:1,base:"#342847",secondary:"#8b6984",trim:"#ceadbd",pattern:"checks",women:true},
    {id:"panel",label:"Vestido bicolor",cut:1,base:"#542a44",secondary:"#b75d78",trim:"#efbfcb",pattern:"split",women:true},
    design("g","Pantalón gótico ancho","#22212a","#51505a","#cdc7d1","goth","wide"),
    design("b","Pantalón azul relajado","#507b9e","#6f93ad","#a0bfd1","seams","wide"),
    design("d","Jeans índigo","#243248","#476181","#7789a3","seams","regular","denim"),
    design("x","Jeans desgastados","#45678e","#6585a6","#a0c1db","rips","slim","denim"),
    design("r","Pantalón negro con raya","#24242c","#343641","#a14853","stripe","slim"),
    design("s","Pantalón sastre gris","#828a95","#99a0ac","#b3bac3","crease","slim"),
    design("l","Pantalón de lino","#d2c6b1","#bdb39e","#ebe1cf","crease","wide"),
    design("w","Pantalón chocolate","#594030","#674c39","#92745c","seams","wide"),
    design("j","Joggers negros","#252630","#3c3d4b","#6b6b78","jog","slim"),
    design("u","Cargo negro","#282930","#43464d","#777c83","seams","cargo"),
    design("k","Jeans negros rasgados","#292933","#444450","#92939b","rips","slim","denim"),
    design("p","Pantalón blanco ajustado","#e2dfdf","#d1ced3","#f1f0f0","crease","slim"),
    design("t","Bermuda azul marino","#243752","#36506d","#8298ad","seams","short"),
    ...womensBottoms,
  ],
  fx:[
    {id:"court",label:"Tenis retro",cut:1,base:"#e1d5bb",secondary:"#435f6a",trim:"#faf4dd",pattern:"panelled"},
    {id:"chunky",label:"Tenis chunky",cut:1,base:"#dbdce0",secondary:"#87899c",trim:"#b3b1c5",pattern:"panelled",fit:"chunky"},
    {id:"loafer",label:"Mocasines",cut:2,base:"#3d2926",secondary:"#563935",trim:"#9d7256",pattern:"solid"},
    {id:"heel",label:"Zapatillas bicolor",cut:3,base:"#80334a",secondary:"#cc6884",trim:"#62283c",pattern:"split"},
    design("w","Tenis blancos clásicos","#e4e5e8","#bcbfc7","#fafafa","laces","regular","panelled",1),
    design("v","Tenis de skate","#292a31","#555764","#e1e0df","skate","regular","panelled",1),
    design("r","Tenis rojos","#bf343d","#8f282d","#f2ece8","laces","regular","panelled",1),
    design("h","Tenis altos","#e3e1e2","#7c7f8c","#f9f6ef","laces","high","panelled",1),
    design("s","Mocasines de ante","#86868e","#6d6f79","#c4bdb1","loafer","regular","solid",2),
    design("b","Botas café","#765039","#5d392e","#b49373","boot","high","solid",2),
    ...newShoes,
  ],
};
export const mensLooks=[
  ["Street gótico","g","g","v"],["Oxford casual","o","denim","w"],["Capas urbanas","l","r","v"],
  ["Azul monocromático","b","b","w"],["Denim de trabajo","w","d","b"],["Polo y denim","r","x","r"],
  ["Sastre gris","s","s","s"],["Lino claro","i","l","b"],["Chocolate relajado","c","w","v"],
  ["Varsity morada","v","j","h"],["Utilitario negro","u","u","w"],["Bomber con corbata","a","l","s"],
  ["Biker contrastado","m","s","w"],["Biker oscuro","n","k","h"],["Suéter gris y blanco","z","p","w"],
  ["Camisa y botas","h","x","b"],["Denim azul","d","denim","w"],["Verano en azul","y","t","w"],
];
export function fashionItem(slot,id,body){
  return fashionCatalog[slot]?.find(item=>item.id===id&&(slot==="fx"||((!item.women||body===2)&&(!item.men||body===1))))??
    holidayGarment(slot,id,body);
}
export function footwearGroup(item){
  return item.group??(item.cut===1?"Tenis":item.cut===3?"Tacones":item.detail==="boot"?"Botas":"Formal y flats");
}
const textures=new Map();
export function fashionPalette(item,custom){
  if(!item||!custom)return item;
  if(item.holiday)return {...item,base:custom}; // Keep fur, embroidery and belt details legible.
  const parse=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const toHex=a=>"#"+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,"0")).join("");
  const sample=parse(item.base),target=parse(custom);
  const recolor=(c)=>toHex(parse(c).map((v,i)=>target[i]+(v-sample[i])*.78));
  return {...item,base:custom,secondary:recolor(item.secondary),trim:recolor(item.trim)};
}
export function fashionTexture(slot,item,custom){
  if(!item)return null;
  const key=slot+":"+item.id+":"+(custom??"");
  if(!textures.has(key)){
    if(textures.size>=128)textures.delete(textures.keys().next().value);
    const spec=fashionPalette(item,custom);
    textures.set(key,item.holiday?makeHolidayFabric(slot,spec):makeGarmentTexture(slot,{matches:true,mark:spec.trim,...spec}));
  }
  return textures.get(key);
}
