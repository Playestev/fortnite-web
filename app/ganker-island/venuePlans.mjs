export const TIMBER_STAIR={x:7,half:1.235,start:2.79,run:.270,rise:.132,count:8,back:.13};
const s=TIMBER_STAIR;
export const TIMBER_STEPS=Object.freeze(Array.from({length:s.count},(_,i)=>({
  x0:s.x-s.half,x1:s.x+s.half,y0:i===s.count-1?s.back:Math.round((s.start-(i+1)*s.run)*1000)/1000,
  y1:Math.round((s.start-i*s.run)*1000)/1000,top:(i+1)*s.rise,
})));
export const STAIR_RAILS=Object.freeze([-1,1].map(side=>({
  x0:s.x+side*(s.half+.03)-.080,x1:s.x+side*(s.half+.03)+.080,y0:s.back,y1:s.start+.035,z0:0,z1:1.91,
})));
export const timberHeight=(x,y)=>TIMBER_STEPS.findLast(t=>x>=t.x0&&x<=t.x1&&y>=t.y0&&y<=t.y1)?.top??0;
export const timberLanding=(x,y)=>Math.abs(x-s.x)<s.half-.22&&y>.13&&y<.92&&timberHeight(x,y)>=1.04;
export const TICKET_STAND={x:13.10,y:4.58,width:.80,length:1.00,height:1.36};
export const TICKET_POINT=[12.49,4.58];
export const VOICE_INVITE="https://discord.gg/bGgaPEzpx";
export const DISCORD_SIGN={x:8.90,y:2.65,half:.31,height:1.76};
export const DISCORD_POINT=[8.90,2.92];
export const cleanTicket=n=>Number.isInteger(n)&&n>=1&&n<=100?n:null;
export const ticketSerial=n=>String(cleanTicket(n)??0).padStart(3,"0");
export const ticketDigits=Object.freeze([
  "111101101101111","010110010010111","111001111100111","111001111001111","101101111001001",
  "111100111001111","111100111101111","111001001001001","111101111101111","111101111001111",
]);
