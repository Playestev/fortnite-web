import { faceLabels, womenFaceLabels, makeupStyles, lipStyles, lashStyles } from "./faceStyles.mjs";
import { outfitSize,validOutfit } from "./outfitPixels.mjs";
import { fashionFields,fashionItem } from "./fashionCatalog.mjs";
import { referenceHairLabels } from "./womensHair.mjs";
import { earringStyles,earringSides } from "./earrings.mjs";
import { accessoryGroups } from "./accessories.mjs";
import { holidayColorFields,holidayLook } from "./holidayWardrobe.mjs";

export const defaultWardrobe=Object.freeze({
  wardrobe:2, body:0,h:100,sk:"#efa876",hs:0,hc:"#66402c",
  fs:0,sz:100,b:0,m:0,
  t:0,tc:"#ffffff",p:0,pc:"#ffffff",f:0,fc:"#ffffff",
});
export const wardrobeOptions={
  hs:["Pelón","Corto","Copete","Rizado","Melena"],
  fs:faceLabels,
  b:["Sin barba","Barba de tres días","Barba corta perfilada","Barba completa","Barba cola de pato","Barba larga","Perilla","Barba con línea lateral"],
  m:["Sin bigote","Lápiz","Clásico","Chevron","De manubrio","Separado"],
  t:["Playera","Blusa"],p:["Pantalón","Vestido"],f:["Descalzo","Tenis","Zapatos","Zapatillas"],
};
export const mensHair=[
  "Pelón","Mullet ondulado","Peinado lateral","Ondulado con desvanecido","Crop francés",
  "Fleco ondulado","Mid fade con textura","High fade rapado","Chongo",
  "Copete con desvanecido alto","Fleco texturizado","Melena en capas",
  "Fleco cortina","Burst fade rizado","Corte tazón texturizado",
  "Pompadour con raya","Peinado hacia atrás","Puntas texturizadas","Clásico ondulado","Hacia atrás con chongo bajo",
];
export const womensHair=[...wardrobeOptions.hs,"Bob graduado","Shag en capas","Capas con fleco cortina",...referenceHairLabels];
export function haircutOptions(body){return body===1?mensHair:body===2?womensHair:wardrobeOptions.hs;}
export function faceOptions(body){return body===2?womenFaceLabels:faceLabels;}
export function hairTones(look){
  const [top,bottom]=look.hc.split("/");
  return [top,bottom||top,Boolean(bottom)];
}
// The original multiplayer table accepts 256-byte looks. Use a versioned
// compact representation when a fully accessorized avatar would exceed it.
// Append new fields at the end so existing saved positions remain readable.
// gl and gc are retired, but their positions stay reserved for older looks.
const roomNumbers=["h","hs","fs","sz","b","m","t","p","f","cm","pb","mu","bt","hp","mk","lp","ls","er","es","nk","bg","wr","rg","gl","hd"];
const roomColors=["sk","hc","tc","pc","fc","bc","mc","lc","ec","jc","ac","gc","yc"];
const roomItems=["ct","cp","cf"];
const roomFields=[...roomNumbers,...roomColors,...roomItems,"holiday",...Object.values(holidayColorFields)];
const packedColors=new Set([...roomColors,...Object.values(holidayColorFields)]);
const coveredByHoliday=["ct","cp","cf","tx","px","fx","tc","pc","fc","t","p","f","cm"];
function unpackLook(source){
  if(typeof source.q!=="string"||source.q.length>225||!/^1\.[a-z0-9./-]+$/.test(source.q))return source;
  const cells=source.q.slice(2).split(".");
  if(cells.length>roomFields.length)return source;
  const packed={...source};
  cells.forEach((cell,i)=>{
    if(!cell)return;
    if(i<roomNumbers.length){
      if(/^-?[a-z0-9]{1,2}$/.test(cell))packed[roomFields[i]]=parseInt(cell,36);
    }else if(packedColors.has(roomFields[i])){
      packed[roomFields[i]]=cell.split("/").map(v=>"#"+v).join("/");
    }else packed[roomFields[i]]=cell;
  });
  return packed;
}
export function cleanWardrobe(input){
  const result={...defaultWardrobe};
  if(input?.wardrobe!==2)return result;
  input=unpackLook(input);
  result.body=[1,2].includes(input.body)?input.body:0;
  if(Number.isInteger(input.h))result.h=Math.max(85,Math.min(115,input.h));
  if(Number.isInteger(input.sz))result.sz=Math.max(75,Math.min(118,input.sz));
  for(const k of ["sk","hc","tc","pc","fc"]){
    if(typeof input[k]==="string"&&/^#[\da-f]{6}$/i.test(input[k]))result[k]=input[k].toLowerCase();
  }
  if(typeof input.hc==="string"&&/^#[\da-f]{6}\/#[\da-f]{6}$/i.test(input.hc))result.hc=input.hc.toLowerCase();
  if(result.body===1&&typeof input.bc==="string"&&/^#[\da-f]{6}$/i.test(input.bc))result.bc=input.bc.toLowerCase();
  for(const [k,items] of Object.entries(wardrobeOptions)){
    if(Number.isInteger(input[k])&&input[k]>=0&&input[k]<(k==="hs"?haircutOptions(result.body):k==="fs"?faceOptions(result.body):items).length)result[k]=input[k];
  }
  if(result.body!==2){result.t=0;result.p=0;}
  if(result.body!==1){result.b=0;result.m=0;}
  if(result.body===1){
    if(Number.isInteger(input.pb)&&input.pb>0)result.pb=Math.min(5,input.pb);
    if(Number.isInteger(input.mu)&&input.mu>0)result.mu=Math.min(5,input.mu);
  }
  if(result.body&&Number.isInteger(input.es)&&input.es>0&&input.es<earringSides.length)result.es=input.es;
  if(result.body&&Number.isInteger(input.er)&&input.er>0&&input.er<earringStyles.length){
    result.er=input.er;
    if(typeof input.ec==="string"&&/^#[\da-f]{6}$/i.test(input.ec))result.ec=input.ec.toLowerCase();
  }
  if(result.body){
    for(const group of accessoryGroups){
      const {key,names,color}=group,value=input[key];
      if(Number.isInteger(value)&&value>0&&value<names.length){
        result[key]=value;
        if(typeof input[color]==="string"&&/^#[\da-f]{6}$/i.test(input[color]))result[color]=input[color].toLowerCase();
      }
    }
  }
  if(result.body===2){
    if(Number.isInteger(input.bt)&&input.bt)result.bt=Math.max(-2,Math.min(4,input.bt));
    if(Number.isInteger(input.hp)&&input.hp)result.hp=Math.max(-3,Math.min(3,input.hp));
    if(Number.isInteger(input.mk)&&input.mk>0&&input.mk<makeupStyles.length)result.mk=input.mk;
    if(Number.isInteger(input.lp)&&input.lp>0&&input.lp<lipStyles.length)result.lp=input.lp;
    if(Number.isInteger(input.ls)&&input.ls>0&&input.ls<lashStyles.length)result.ls=input.ls;
    for(const [field,active] of [["mc",result.mk],["lc",result.lp]]){
      if(active&&typeof input[field]==="string"&&/^#[\da-f]{6}$/i.test(input[field]))result[field]=input[field].toLowerCase();
    }
  }
  for(const key of Object.keys(outfitSize))if(validOutfit(key,input[key]))result[key]=input[key];
  for(const [slot,field,shape] of [["tx",fashionFields.tx,"t"],["px",fashionFields.px,"p"],["fx",fashionFields.fx,"f"]]){
    const item=result.body&&fashionItem(slot,input[field],result.body);
    if(item&&!item.holiday){result[field]=item.id;result[shape]=item.cut;delete result[slot];}
  }
  const mask=(result.ct?1:0)|(result.cp?2:0)|(result.cf?4:0);
  if(Number.isInteger(input.cm)&&input.cm>=0&&input.cm<=7&&(input.cm&mask))result.cm=input.cm&mask;
  const winter=holidayLook(result.body,input.holiday);
  if(winter){
    result.holiday=winter.id;
    for(const key of Object.values(holidayColorFields))if(typeof input[key]==="string"&&/^#[\da-f]{6}$/i.test(input[key]))
      result[key]=input[key].toLowerCase();
  }
  return result;
}
// Keep the player's usual clothes when dressing up. Only the renderer
// substitutes the three locked seasonal garments and their color overrides.
export function wardrobeForRender(input){
  const look=cleanWardrobe(input),winter=holidayLook(look.body,look.holiday);
  if(!winter)return look;
  const {tx,px,fx}=winter.garments;
  return {...look,ct:tx.id,cp:px.id,cf:fx.id,t:tx.cut,p:px.cut,f:fx.cut,
    tx:undefined,px:undefined,fx:undefined,
    tc:look.htc??tx.base,pc:look.hpc??px.base,fc:look.hfc??fx.base,
    cm:(look.htc?1:0)|(look.hpc?2:0)|(look.hfc?4:0)};
}
export function wardrobeForRoom(input,direction,reserved=0){
  const look=cleanWardrobe(input);
  const d=Number.isInteger(direction)&&direction>=0&&direction<360?direction:270;
  const full={...look,d};
  if(look.holiday)for(const key of coveredByHoliday)delete full[key];
  const size=JSON.stringify(full).length+2*Object.keys(full).length;
  // Old photo textures remain available where the optional texture SQL was
  // installed. They cannot be represented by this catalog-only encoding.
  if(size+reserved<=256||full.tx||full.px||full.fx)return full;
  const q="1."+roomFields.map((field,i)=>{
    const value=full[field];
    if(value===undefined||value===defaultWardrobe[field])return "";
    if(i<roomNumbers.length)return value.toString(36);
    if(packedColors.has(field))return value.replaceAll("#","");
    return value;
  }).join(".").replace(/\.+$/,"");
  return {wardrobe:2,body:look.body,d,q};
}
export function shade(hex,amount){
  return "#"+hex.slice(1).match(/../g).map((c)=>Math.min(255,Math.round(parseInt(c,16)*amount)).toString(16).padStart(2,"0")).join("");
}
export function fabricFor(look,part){
  const base=look[{shirt:"tc",pants:"pc",shoe:"fc"}[part]]??"#ffffff";
  return ["",base,shade(base,1.15),shade(base,.83),shade(base,.62)];
}
