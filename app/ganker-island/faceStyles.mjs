const eye={
  star:[".##.","#w##","####",".##."],
  happy:[".##.","#..#","#..#","...."],
  sweet:["..#.",".##.","#w##",".##."],
  closed:["....","#..#",".##.","...."],
  wink:["....","....","####","...."],
  cross:["#..#",".##.",".##.","#..#"],
  heart:["r.rr","rrrr",".rr.","..r."],
  shaded:["####","####",".##.","...."],
  sleepy:["....","####",".##.","...."],
  worry:[".##.","#...","#w##",".##."],
  angry:["#...",".##.","#w##",".##."],
  dotted:[".#.#","#...","#w#.",".##."],
  tears:[".##.","#w##","####",".bb."],
  cry:["####",".##.",".bb.",".bb."],
  soft:[".##.","#w##",".###","..#."],
  lash:["#.#.",".###","#w##",".##."],
  arc:[".##.","#..#","....","...."],
  sparkle:[".w#.","####","##w#",".##."],
};
const mouth={
  smile:["#...#",".#.#.","..#.."], happy:["#...#","#...#",".###."],
  line:[".....","#####","....."], smirk:["....#","...#.","..#.."],
  open:[".###.","#####","#rrr#","#####"], dot:[".....","..#..","....."],
  frown:[".###.","#...#","#...#"], tongue:["#...#",".###.","..rr."],
  small:[".....",".#.#.","..#.."], kiss:["..##.","...#.","..##."],
  grin:["#...#","#####",".rrr.","....."],
  gloss:[".###.","#ww##",".rrr."],
  gentle:[".....","#...#",".###."],
};
const faces=[
  ["Sonrisa dulce","star","star","smile"],["Ojitos felices","happy","happy","smile"],
  ["Feliz","happy","happy","happy"],["Serio","sweet","sweet","line"],
  ["Sonrisa ladeada","sweet","sweet","smirk"],["Carcajada","cross","cross","open"],
  ["Encantado","sweet","sweet","happy"],["Preocupado","worry","worry","frown"],
  ["Dormido","closed","closed","dot"],["Risueño","star","star","happy"],
  ["Guiño","wink","star","smirk"],["Tímido","worry","worry","dot"],
  ["Enamorado","heart","heart","smile"],["Puchero","angry","sweet","dot"],
  ["Lengüita","star","star","tongue"],["Sonrisa amplia","sparkle","sparkle","happy"],
  ["A punto de llorar","tears","tears","frown"],["Contento","closed","closed","smile"],
  ["Aburrido","sleepy","sleepy","line"],["Risa nerviosa","worry","worry","small"],
  ["Sonrisa pequeña","star","worry","small"],["Sorprendido","sweet","worry","open"],
  ["Molesto","angry","angry","frown"],["Sin palabras","happy","happy","line"],
  ["Grito","angry","angry","open"],["Risa con lágrimas","happy","tears","open"],
  ["Susto","tears","worry","open"],["Besito","happy","happy","kiss"],
  ["Llorando","cry","cry","line"],["Dudoso","sleepy","worry","smirk"],
];
const womenFaces=[
  ["Mirada suave","soft","soft","gentle"],["Pestañas suaves","lash","lash","line"],
  ["Radiante","sparkle","sparkle","grin"],["Guiño coqueto","wink","lash","gentle"],
  ["Sonrisa con brillo","soft","soft","gloss"],["Alegría suave","arc","arc","gentle"],
  ["Mirada chispeante","sparkle","soft","small"],["Sonrisa tranquila","arc","arc","line"],
];
const allFaces=[...faces,...womenFaces];
export const faceLabels=faces.map(([label])=>label);
export const womenFaceLabels=allFaces.map(([label])=>label);
export const makeupStyles=["Sin maquillaje","Rubor suave","Delineado alado","Sombra satinada","Glam"];
export const lipStyles=["Sin labial","Mate","Brillo","Degradado"];
export const lashStyles=["Sin pestañas extra","Naturales","Abanico","Ojo de gato","Volumen glam"];
// The lash shapes extend out and up from the actual outer edge of each eye,
// so a wink or closed expression doesn't leave a floating line.
const lashStrokes=[
  null,
  [[.30,-.37,.61,.49],[.77,-.72,.43,.58]],
  [[.24,-.32,.64,.63],[.68,-.66,.49,.97],[1.10,-1.02,.47,.69],[.17,-1.24,.38,.72]],
  [[.30,-.11,.79,.61],[.90,-.33,.72,.58],[1.43,-.63,.65,.65],[1.83,-.97,.48,.56]],
  [[.24,-.32,.77,.66],[.80,-.61,.78,.93],[1.26,-.94,.65,.78],[.19,-1.27,.49,.93],[-.43,-.87,.46,.87],[-.71,-.43,.46,.59]],
];
export function lashPixels(style,dots){
  const strokes=lashStrokes[style];
  if(!strokes)return [];
  const out=[];
  for(const side of [-1,1]){
    const eye=dots.filter(([x,y,m])=>y<4&&(side<0?x<6:x>8)&&m==="#");
    if(!eye.length)continue;
    const edge=side<0?Math.min(...eye.map(p=>p[0])):Math.max(...eye.map(p=>p[0]));
    const line=Math.min(...eye.filter(([x])=>x===edge).map(([,y])=>y));
    for(const [dx,dy,w,h] of strokes){
      const x=edge+side*dx;
      out.push([Math.max(-.30,Math.min(14.30,x)),line+dy,w,h]);
    }
  }
  return out;
}
export function facePixels(style,talking=false){
  const [,left,right,expression]=allFaces[style]??faces[0];
  const dots=[];
  const paint=(rows,x,y,mirror=false)=>rows.forEach((row,j)=>[...(mirror?[...row].reverse().join(""):row)].forEach((mark,i)=>{
    if(mark!==".")dots.push([x+i,y+j,mark]);
  }));
  paint(eye[left],1,0);paint(eye[right],10,0,true);
  paint(["pp"],0,4);paint(["pp"],13,4);
  paint(mouth[talking?"open":expression],5,5);
  return dots;
}
