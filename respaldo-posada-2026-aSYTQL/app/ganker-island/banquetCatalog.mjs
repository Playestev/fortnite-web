// The stage service points are also checked by the Supabase RPCs.
export const TABLE={x:2.43,y:6.16,width:1.34,length:4.18,height:.82};
export const ICE={x:1.22,y:3.44,width:.71,length:.81,height:1.56};
export const PHOTO={x:11.96,y:6.85,width:1.58,length:1.91,height:2.23};
export const PHOTO_ENTRY=[10.98,6.85];
export const ICE_ENTRY=[1.76,3.44];
export const TABLE_POINTS=[[3.15,4.66],[3.15,6.16],[3.15,7.66]];

const menu=(es,en,base,highlight,drink=false,hot=false)=>({es,en,base,highlight,drink,hot});
export const MENU=Object.freeze([
  menu("Pan de la posada","Holiday bread","#b16a2d","#f0c17a"),
  menu("Ponche navideño","Christmas punch","#a74b38","#f5a45a",true,true),
  menu("Cerveza","Beer","#ca961e","#fff1c3",true),
  menu("Café","Coffee","#563027","#e7ccb2",true,true),
  menu("Pierna de pavo","Turkey leg","#9a4f30","#e7ae63",false,true),
  menu("Pierna de cerdo con puré y verduras","Roast pork with mashed potatoes and vegetables","#ab6649","#f4d6ab",false,true),
]);
const iceColors=[
  ["Vainilla","Vanilla","#fff0bc","#e4bf7a"],["Fresa","Strawberry","#ef99b1","#cd577b"],
  ["Menta","Mint","#b7e3aa","#63af83"],["Mora","Berry","#c8a2e6","#8857c9"],
  ["Chocolate","Chocolate","#a97655","#6f493a"],["Arándano","Blueberry","#8dcee9","#559ac7"],
  ["Mango","Mango","#ffd66d","#e9a546"],["Frambuesa","Raspberry","#f47888","#b34163"],
  ["Pistache","Pistachio","#d0e998","#90a953"],["Nube","Cloud","#d1ebee","#a6b0de"],
];
export const ICE_FLAVORS=Object.freeze(Array.from({length:20},(_,i)=>{
  const [es,en,base,highlight]=iceColors[i%10];
  return {es:`Helado de ${es.toLowerCase()}`,en:`${en} ice cream`,base,highlight,twist:i>=10};
}));
export const banquetItem=item=>item?.kind==="food"?MENU[item.style]:item?.kind==="ice"?ICE_FLAVORS[item.style]:null;
export const stageStations=Object.freeze([
  ...TABLE_POINTS.map(p=>({id:"banquet",p,range:1.36,z:1.06})),
  {id:"ice",p:ICE_ENTRY,range:1.23,z:1.24},
  {id:"photo",p:PHOTO_ENTRY,range:1.39,z:1.75},
  {id:"photo",p:[11.87,6.85],range:1.07,z:1.65},
]);

export const stageFurniture=Object.freeze([
  {x0:TABLE.x-TABLE.width/2,x1:TABLE.x+TABLE.width/2,y0:TABLE.y-TABLE.length/2,y1:TABLE.y+TABLE.length/2,z0:0,z1:TABLE.height},
  {x0:ICE.x-ICE.width/2,x1:ICE.x+ICE.width/2,y0:ICE.y-ICE.length/2,y1:ICE.y+ICE.length/2,z0:0,z1:ICE.height},
  // Keep the entrance clear, with solid side walls, ceiling and back.
  {x0:11.19,x1:12.75,y0:5.90,y1:6.06,z0:0,z1:PHOTO.height},
  {x0:11.19,x1:12.75,y0:7.65,y1:7.81,z0:0,z1:PHOTO.height},
  {x0:12.63,x1:12.78,y0:5.91,y1:7.80,z0:0,z1:PHOTO.height},
  {x0:11.21,x1:12.78,y0:5.91,y1:7.79,z0:2.03,z1:PHOTO.height},
]);
export function stageExtraBlocks(x,y,r){
  return stageFurniture.some(o=>o.z0===0&&Math.hypot(x-Math.max(o.x0,Math.min(o.x1,x)),y-Math.max(o.y0,Math.min(o.y1,y)))<r);
}
