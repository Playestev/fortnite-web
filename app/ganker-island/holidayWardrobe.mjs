// The Christmas collection consists of complete presets. Piece IDs are
// deliberately absent from the ordinary shopping/wardrobe grids.
export const santaHatStyle=10;
export const holidayColorFields=Object.freeze({tx:"htc",px:"hpc",fx:"hfc"});
const cream="#fff0da",scarlet="#c42b40",coal="#211d28",gold="#e9b964",pine="#28764f",warm="#844431";
const spec=[
  ["bq","Pijama Bosque Nevado","Pijama Bosque Nevado","Snowy Forest pajamas",
    ["#ede5d5",pine,scarlet,"forest"],["#e3e0d0",pine,scarlet,"forest"]],
  ["nd","Suéter Nórdico","Vestido Nórdico","Nordic knit",
    ["#9c6649","#6d493d",cream,"nordic"],["#b88966","#6d493d",cream,"nordic"]],
  ["sa","Traje de Santa","Vestido Señora Claus","Santa suit",
    [scarlet,"#8c182d",cream,"santa"],["#bc2037","#82132b",cream,"santa"]],
  ["bs","Suéter de Bastones","Suéter de Bastones","Candy Cane sweater",
    ["#bf2d41","#931d30",cream,"candy"],["#282634","#444151",cream,"cloth"]],
  ["rr","Pijama Reno Rojo","Pijama Reno Rojo","Red Reindeer pajamas",
    ["#ba2439",warm,gold,"deer"],["#3c2231","#29745b","#e04b55","tartan"]],
  ["rn","Pijama Reno de Noche","Pijama Reno de Noche","Midnight Reindeer pajamas",
    ["#211f2d",warm,cream,"nightdeer"],["#781d32","#32222e","#e87078","snowplaid"]],
  ["eq","Pijama Escocesa","Pijama Escocesa","Tartan Lounge pajamas",
    ["#eaded0","#b9a99f",cream,"cloth"],["#a82b40","#2c2030","#e78480","tartan"]],
  ["fg","Traje Fiesta GKG","Conjunto Fiesta GKG","GKG Christmas partywear",
    ["#176346","#0c493b",gold,"party"],["#1b6047","#124436","#d0a566","party"]],
];

function piece(slot,id,label,swatch,extra={}){
  const [base,secondary,trim,holidayPattern]=swatch;
  return Object.freeze({id,label,base,secondary,trim,holidayPattern,holiday:true,pattern:"solid",...extra,slot});
}
const byBody=new Map();
const byId=new Map();
for(const body of [1,2]){
  const list=spec.map(([key,men,women,english,top,pants])=>{
    const female=body===2,label=female?women:men,id=(female?"w":"m")+key,skirt=female&&["nd","sa","fg"].includes(key);
    const winter=["nd","sa","fg"].includes(key),scarletTrim=key==="sa",cane=key==="bs";
    const bottom=key==="nd"&&!female?["#d4b392","#977259","#ead0b4","cloth"]:
      cane&&female?["#f0dbbd","#b7a089",cream,"cloth"]:pants;
    const footwear=scarletTrim?[coal,"#3c3543","#dec186","buckles"]:
      key==="nd"&&female?["#d8c6ac","#a38c7e",cream,"cloth"]:
      key==="fg"?["#252232","#414351",gold,"buckles"]:
      [cane?"#48362e":bottom[0],bottom[1],cream,"slipper"];
    const garments=Object.freeze({
      tx:piece("tx","x"+id,label,top,{cut:0,fit:"long",detail:key==="fg"&&!female?"tie":"crew",
        sleeveAccent:scarletTrim?"fur":cane?"cane":key==="nd"?"knit":null}),
      px:piece("px","x"+id,label,bottom,{cut:skirt?1:0,fit:skirt?"pleat":cane||key==="fg"?"slim":"wide",
        ...(skirt?{tailored:true,detail:scarletTrim?"fur":key==="fg"?"belt":"seams"}:{})}),
      fx:piece("fx","x"+id,label,footwear,{cut:winter?2:1,
        ...(winter?{shape:key==="nd"&&female?"knee":"winter",fit:"high",detail:"boot"}:{fit:"regular"})}),
    });
    const outfit=Object.freeze({id,body,label,english:scarletTrim&&female?"Mrs. Claus dress":key==="nd"&&female?"Nordic knit dress":english,garments});
    byId.set(id,outfit);
    return outfit;
  });
  byBody.set(body,Object.freeze(list));
}
const empty=Object.freeze([]);
export const holidayLooks=body=>byBody.get(body)??empty;
export function holidayLook(body,id){
  const outfit=byId.get(id);
  return outfit?.body===body?outfit:undefined;
}
export function holidayGarment(slot,id,body){
  return typeof id==="string"&&id[0]==="x"?holidayLook(body,id.slice(1))?.garments[slot]:undefined;
}

export function applyHolidayLook(look,id){
  const next={...look,holiday:holidayLook(look.body,id)?.id};
  // Do not overwrite the ordinary outfit or import alternate seasonal
  // recolors when switching to a different design.
  if(next.holiday!==look.holiday)for(const key of Object.values(holidayColorFields))delete next[key];
  return next;
}
