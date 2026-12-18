// Rows are ordered from the top of the lid to the bottom of the eye.
export const eyes=[
  ["Ovalado",["..####...","..w#i#..."," .ww#iw..",".wwwwww..","..#####.."]],
  ["Almendrado fino",["....##...","..#####..",".ww#iww#.","..wwwww..","..####..."]],
  ["Almendrado abierto",["...###...","..#####..",".ww#iww..",".wwwiwww.","..######."]],
  ["Párpado recto",[".........","..#####..",".#######.","...#i#...","...###..."]],
  ["Párpado curvo",["...###...","..#####..",".##iii##.","...#i#...","...###..."]],
  ["Delineado ascendente",[".......#.","..#####..",".#######.","..w#i....","...##...."]],
  ["Delineado ancho",["..######.","..##ii##.",".#wi#ww..","...#i#...","..#####.."]],
  ["Párpado corto",[".........","..#####..",".#######.","...##i...","...###..."]],
  ["Delineado alado",[".......#.","..######.",".#ww#i#..",".wwwiww..","..#####.."]],
  ["Pestañas largas",[".#.#.#.#.","..#####..",".wwiiiww.","..w#i#w..","...###..."]],
  ["Redondo superior",["...###...","..#####..",".#w#iww#.","..w#i#w..","...###..."]],
  ["Redondo delineado",["...###...","..##i##..",".#w#i#w#.",".#wwiww#.","..#####.."]],
  ["Mirada rasgada",["..#####..",".###i###.","..w#iw##.","...###...","........."]],
  ["Almendra suave",["...####..","..##ii##.",".#w#iwww.","..wwwww..","...####.."]],
  ["Pestañas laterales",[".......#.","...#####.",".#w#iww..","..w#iww..","...###..."]],
  ["Ala curva",[".......#.","......##.","..#####..",".#wi#ww..","..#####.."]],
  ["Ala doble",["......##.",".......#.","...#####.",".#wi##w..","..#####.."]],
  ["Óvalo grueso",["..#####..",".##iii##.",".#i##iw#.",".#wiiww#.","..#####.."]],
  ["Diamante",["...###...","..##i##..",".#wiiiww#","..#www#..","...###..."]],
  ["Delineado inferior",[".........","..#####..",".wwiiiww.","..wiiiww.","########."]],
];

export function eyeRuns(style){
  const rows=(eyes[style]??eyes[0])[1], runs=[];
  rows.forEach((raw,y)=>{
    const row=raw.replace(/ /g,".");
    for(let start=0;start<row.length;){
      const mark=row[start];let end=start+1;
      while(row[end]===mark)end++;
      if(mark!==".")runs.push([start,y,end-start,mark]);
      start=end;
    }
  });
  return runs;
}
