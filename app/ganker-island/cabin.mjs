// Height above the eye in units of the camera-to-floor distance.
export const CABIN_ROOF = 1.86;
export const CABIN_RIDGE = 3.36;
const HALF_WIDTH=7;
const ROOF_PITCH=(CABIN_RIDGE-CABIN_ROOF)/HALF_WIDTH;
export const gableHeight=(x)=>CABIN_RIDGE-Math.abs(x-HALF_WIDTH)*ROOF_PITCH;

export function gableProjection(x,dx) {
  return {
    x,dx,leftHeight:CABIN_ROOF+x*ROOF_PITCH,rightHeight:CABIN_ROOF+(14-x)*ROOF_PITCH,
    tilt:dx*ROOF_PITCH,
  };
}
export function gableDistance(ray,eye,slope,maxDepth){
  const dl=slope-ray.tilt, dr=slope+ray.tilt;
  let closest=maxDepth;
  if(dl>0){
    const t=(ray.leftHeight-eye)/dl, x=ray.x+ray.dx*t;
    if(t>0&&t<closest&&x>=0&&x<=HALF_WIDTH)closest=t;
  }
  if(dr>0){
    const t=(ray.rightHeight-eye)/dr, x=ray.x+ray.dx*t;
    if(t>0&&t<closest&&x>=HALF_WIDTH&&x<=14)closest=t;
  }
  return closest;
}
const WIDTH = 256, HEIGHT = 256, COURSES = 9;
const TAU = Math.PI * 2;
const fraction = (value) => value - Math.floor(value);
function hash(x,y) {
  const n = Math.imul(x + 191, 374761393) + Math.imul(y + 103, 668265263);
  return ((Math.imul(n ^ (n >>> 13), 1274126177) >>> 0) % 8192) / 8192;
}
function smooth(t) { return t*t*(3-2*t); }
function grainNoise(x,y) {
  const a = Math.floor(x), b = Math.floor(y);
  const t = smooth(x-a), v = smooth(y-b);
  const top=hash(a,b)*(1-t)+hash(a+1,b)*t;
  const bottom=hash(a,b+1)*(1-t)+hash(a+1,b+1)*t;
  return top*(1-v)+bottom*v;
}

function makeLogTexture() {
  const result=new Uint8Array(WIDTH*HEIGHT*3);
  for(let row=0;row<HEIGHT;row++) {
    const logY=(row+.5)*COURSES/HEIGHT;
    const log=Math.floor(logY), t=fraction(logY);
    const seam=smooth(Math.min(1,Math.min(t,1-t)*12));
    const round=Math.sin(t*Math.PI);
    const tint=(hash(log,28)-.5)*21;
    for(let col=0;col<WIDTH;col++) {
      const u=col/WIDTH, repeats=u*4;
      const knot=Math.floor(repeats);
      const center=(knot+.25+hash(log,knot)*.5)/4;
      const a=(u-center)*55, b=(t-.35-hash(knot,log+33)*.36)*2.4;
      const oval=Math.hypot(a,b);
      const swell=Math.max(0,1-oval*.64);
      const grain=t*32+Math.sin(u*TAU*3+log)*.43+grainNoise(u*9,t*5+log*9)*1.4+swell*b*6;
      const fiber=Math.sin(grain*TAU)*4+Math.sin((grain*.43+u)*TAU)*5;
      const ring=oval<1.2?Math.cos(oval*24)*swell*17:0;
      const knotDark=oval<.17?34*(1-oval/.17):0;
      const scratches=hash(col,row)<.07?8:0;
      const light=23+round*53+Math.sin(t*TAU)*12+tint+fiber+ring-knotDark-scratches;
      const i=(row*WIDTH+col)*3;
      result[i]=27+light*seam*1.60;
      result[i+1]=17+light*seam*1.08;
      result[i+2]=13+light*seam*.76;
    }
  }
  return result;
}
const wood = makeLogTexture();
// Wall u is distance along the wall; z is measured vertically from the eye.
export function logIndex(u,z) {
  const col=Math.floor(fraction(u/8)*WIDTH);
  const row=Math.floor(fraction((z+1)/(CABIN_ROOF+1))*HEIGHT);
  return (row*WIDTH+col)*3;
}
export function sampleLog(channelIndex) { return wood[channelIndex]; }

const BOARD_W = 48, BOARD_L = 128, FINISHES = 6;
function makeBoardTextures() {
  const pixels = new Uint8Array(BOARD_W*BOARD_L*FINISHES*3);
  for(let finish=0;finish<FINISHES;finish++) {
    for(let row=0;row<BOARD_L;row++) {
      const v=row/(BOARD_L-1);
      for(let col=0;col<BOARD_W;col++) {
        const u=col/(BOARD_W-1);
        const wave=grainNoise(u*4+finish*11,v*3)*.8;
        const warp=Math.sin(v*TAU+finish*.7)*.32 + wave;
        const fiber=Math.sin((u*14.5+warp)*TAU)*4
          + Math.sin((u*25+warp*1.4)*TAU)*3
          + (grainNoise(u*9+finish*13,v*4)-.5)*20;
        const knotU=.28+hash(finish,80)*.44, knotV=.24+hash(93,finish)*.52;
        const knot=Math.hypot((u-knotU)*6,(v-knotV)*13);
        const rings=knot<.88?(Math.cos(knot*29)*5-10)*(1-knot/.88):0;
        const tint=(hash(finish,19)-.5)*33;
        // Slight warm sheen on the worn center; recessed joints stay dark.
        const center=9*Math.sin(u*Math.PI)+5*Math.sin(v*Math.PI);
        const edge=col===0 || row===0 ? .38 : col===1 || row===1 ? .72 : 1;
        const grain=fiber+rings+tint+center;
        const i=((finish*BOARD_L+row)*BOARD_W+col)*3;
        pixels[i]=(118+grain)*edge;
        pixels[i+1]=(74+grain*.72)*edge;
        pixels[i+2]=(48+grain*.56)*edge;
      }
    }
  }
  return pixels;
}
const floorBoards=makeBoardTextures();
export function floorIndex(u,v) {
  const strip=u/.48;
  const board=Math.floor(strip);
  const run=(v+fraction(board*.381966)*2.8)/2.8;
  const plank=Math.floor(run);
  const finish=Math.floor(hash(board,plank)*FINISHES);
  const col=Math.floor(fraction(strip)*BOARD_W);
  const row=Math.floor(fraction(run)*BOARD_L);
  return ((finish*BOARD_L+row)*BOARD_W+col)*3;
}
export function sampleFloor(channelIndex) { return floorBoards[channelIndex]; }

export const cabinRug={red:[126,23,43],dark:[79,20,33],light:[149,31,53],gold:[210,152,65],glint:[244,191,97]};

const lampColors=[
  [[173,38,45],[255,114,103],[255,229,196]],
  [[182,111,40],[255,199,85],[255,247,193]],
  [[22,127,92],[103,239,166],[226,255,203]],
  [[48,95,153],[120,200,255],[232,246,255]],
  [[176,62,55],[255,135,111],[255,237,202]],
  [[161,127,58],[250,220,115],[255,252,214]],
];
const wireHeight=(s)=>1.735-.105*Math.sin(Math.PI*fraction(s/2))**2;
// A single continuous string; distance is measured around the room, not per wall.
export function holidayWire(s){
  const slot=Math.floor(s*2),center=(slot+.5)*.5;
  return {wire:wireHeight(s),by:wireHeight(center),bx:s-center,palette:lampColors[(slot%lampColors.length+lampColors.length)%lampColors.length]};
}
export function holidayBulb({wire,by,bx,palette},z){
  const y=by-z,a=Math.abs(bx);
  if(a<.027&&y>-.006&&y<.055)return y<.028?[38,52,36]:[102,108,66];
  if(y>=.05&&y<=.165&&a<.062){
    const edge=Math.hypot(bx/.061,(y-.102)/.063);
    if(edge<1)return edge>.76?palette[0]:bx<.006&&y<.125?palette[2]:palette[1];
  }
  const cord=Math.abs(z-wire);
  return cord<.019?cord<.007?[26,44,31]:[51,60,40]:null;
}

const doorPlanks = [[82,49,35],[103,64,44],[92,55,38],[121,74,47]];
const doorFrame = [[45,29,23],[83,51,34],[139,87,53],[183,117,68]];
const iron = [38,36,35], latch = [216,159,78], sill = [171,119,75];
const doorGlass=[[41,66,81],[91,137,156],[149,183,188]];
const notch=[29,23,23];
const panes = [[90,145,152],[105,163,167],[120,177,178],[133,187,184]];
const glassSheen = [153,204,197], softSheen = [137,189,184];
const windowFrame = [[54,32,24],[94,53,32],[130,76,45],[162,101,61],[190,126,80]];
export const CABIN_DOOR={center:7,xScale:.62,zScale:.76};
const ARCH_WINDOW={center:4.5,xScale:.43,zScale:.77,sill:0};
export function northWallFeature(across) {
  return Math.abs(across-CABIN_DOOR.center)<1.26*CABIN_DOOR.xScale?"door":null;
}
export function sideWallFeature(across){
  return Math.abs(across-ARCH_WINDOW.center)<1.77*ARCH_WINDOW.xScale?"archWindow":null;
}
export function featureColor(feature, u, z) {
  if(feature==="door"){
    // Shrink about the threshold, so the door remains flush with the floor.
    z=(z+1)/CABIN_DOOR.zScale-1;
    if(z< -1 || z>1.30) return null;
    const x=(u-CABIN_DOOR.center)/CABIN_DOOR.xScale, edge=Math.abs(x);
    const arch=Math.hypot(x/1.25,Math.max(0,(z-.90)/.40));
    if(arch>=1) return null;
    if(z<-.93) return z<-.977?iron:sill;
    if(arch>.90) return doorFrame[arch>.984?0:arch>.965?3:arch>.935?2:1];
    const rail=Math.abs(edge-.64);
    if(rail<.048) return doorFrame[rail<.018?2:0];
    if(edge<.24&&z>.22&&z<.72){
      if(edge>.17||z<.28||z>.66||edge<.022||Math.abs(z-.47)<.022)return iron;
      return doorGlass[x-z*.24>-.12&&x-z*.24<-.063?2:z>.55?0:1];
    }
    if(x>-.53&&x<-.39&&z>-.50&&z<-.005){
      if(x>-.48&&x<-.43&&z>-.34&&z<-.10)return latch;
      return iron;
    }
    const hinge=edge<.62&&x>.47&&(Math.abs(z-.73)<.029||Math.abs(z+.74)<.029);
    const railY=Math.min(Math.abs(z+.22),Math.abs(z-.88),Math.abs(z+.83));
    if(hinge)return iron;
    if(railY<.038)return doorFrame[railY>.025?2:1];
    const plank=(x+1.14)*4.3, joint=fraction(plank);
    if(joint<.05)return doorFrame[0];
    if((Math.abs(z-.82)<.044||Math.abs(z+.15)<.037||Math.abs(z+.76)<.045)&&Math.abs(joint-.5)<.078)return notch;
    const knot=hash(Math.floor(plank),Math.floor(z*23));
    return doorPlanks[knot>.94?0:(Math.floor(plank)+8)%4];
  }
  if(feature!=="archWindow")return null;
  z=(z+1-ARCH_WINDOW.sill)/ARCH_WINDOW.zScale-1;
  if(z< -1||z>1.63) return null;
  const x=(u-ARCH_WINDOW.center)/ARCH_WINDOW.xScale, edge=Math.abs(x);
  if(z<-.87) return edge<1.75?windowFrame[z<-.96?0:z<-.91?2:4]:null;
  const crown=Math.max(0,(z-.63)/1.0);
  const outline=Math.hypot(x/1.60,crown);
  if(outline>1) return null;
  if(outline>.87){
    const highlight=outline>.90&&outline<.93;
    return windowFrame[outline>.984?0:highlight?4:outline>.95?2:outline>.91?3:1];
  }
  const crossbar=Math.min(Math.abs(z-.62),Math.abs(z+.12),Math.abs(z+.55));
  if(edge<.077||crossbar<.057) return windowFrame[x<0&&edge<.06||z>0&&crossbar<.02?3:1];
  const stripe=fraction((x-z*.95)*.53+.82);
  if(stripe>.12&&stripe<.25) return glassSheen;
  if(stripe>.25&&stripe<.32) return softSheen;
  return panes[z>.89?0:z>.43?1:z>-.24?2:3];
}

export const roofColors = [
  [42,25,24], [78,45,34], [101,61,43], [116,74,49], [133,84,55], [58,34,28],
];
export function roofTile(u,v) {
  const beam=fraction(u/2.6);
  if(beam<.078) return beam<.027 ? 0 : 1;
  if(fraction(v/4.1)<.033) return 5;
  const plank=v*3.8;
  if(fraction(plank)<.07) return 5;
  return 2+((Math.floor(plank)%3+3)%3);
}

const oak=[[85,44,26],[109,57,33],[143,79,44],[172,103,58],[193,124,71]];
const ceiling=[[128,83,59],[151,101,69],[166,116,79],[184,134,92],[198,150,105]];
export function gableRoofColor(u,v){
  const ridge=Math.abs(u-HALF_WIDTH);
  const beam=fraction((v+.43)/1.65);
  const grain=fraction(u*9.4+Math.floor(v*2)*.21);
  if(ridge<.15) return oak[ridge<.045?1:ridge<.09?3:0];
  if(beam<.125) return oak[beam<.018?0:beam<.047?3:beam>.105?1:grain<.12?2:3];
  if(beam<.16) return ceiling[0];
  const board=v*3.4;
  const seam=fraction(board);
  if(seam<.048)return ceiling[0];
  return ceiling[grain<.09?1:grain>.9?4:2+((Math.floor(board)%2+2)%2)];
}
export function gableEndColor(u,z){
  const ridge=Math.abs(u-HALF_WIDTH);
  const diagonal=gableHeight(u)-z;
  if(diagonal<.15)return oak[diagonal<.04?0:diagonal<.10?3:2];
  if(ridge<.10)return oak[ridge<.04?2:1];
  if(z<CABIN_ROOF+.10)return oak[z<CABIN_ROOF+.035?1:3];
  const slat=fraction(u*4.2);
  return ceiling[slat<.055?0:slat<.14?1:2+((Math.floor(u*4.2)%2+2)%2)];
}
