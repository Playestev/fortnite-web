import { memo } from "react";
import styles from "./island.module.css";

const green=["#102b25","#183c2c","#255038","#35613c","#487647","#688a51"];
const warm=["#ffc964","#ffe294","#fff4c7"];
function random(i,s){return ((Math.imul(i+93,1597334677)^Math.imul(s+17,3812015801))>>>0)%4093/4093;}
const widthAt=(y)=>Math.floor(3+(y-12)*.42);
const rowWidth=(y)=>Math.max(1,widthAt(y)+((y-12)%14)-7);
const canopy=Array.from({length:104},(_,i)=>{
  const y=i+12, half=rowWidth(y);
  return <rect key={y} x={56-half} y={y} width={half*2} height="1" fill={green[i%14<3?0:i%14<7?2:1]}/>;
});
const needles=Array.from({length:600},(_,i)=>{
  const y=15+Math.floor(random(i,7)*98), half=rowWidth(y);
  const x=56+Math.floor((random(i,8)*2-1)*Math.max(0,half-3));
  return <path key={i} d={`M${x} ${y}h3v1h-1v1h-2Z`} fill={green[Math.floor(random(i,9)*green.length)]}/>;
});
const bulbs=Array.from({length:113},(_,i)=>{
  const y=17+Math.floor(random(i,21)*95), half=rowWidth(y);
  const x=56+Math.floor((random(i,22)*2-1)*Math.max(0,half-3));
  return <g key={i} transform={`translate(${x} ${y})`}>
    <path d="M0-2H1V-1H2V1H1V2H-1V1H-2V-1H-1V-2Z" fill="#c18b3b" opacity=".48"/>
    <rect width={i%5===0?2:1} height={i%5===0?2:1} fill={warm[i%3]}/>
  </g>;
});
const lightGroups=Array.from({length:4},(_,group)=>bulbs.filter((_,i)=>i%4===group));
const baubles=[[51,26,3],[62,36,4],[44,49,5],[65,54,4],[52,63,4],[76,72,5],[35,74,5],[49,83,6],[71,87,6],[86,100,7],[29,101,6],[59,109,9],[42,111,7],[74,114,7],[20,109,5]];
const flowers=[[55,18,3],[49,36,4],[61,45,5],[55,55,5],[40,61,5],[71,62,5],[60,72,6],[49,76,5],[76,80,6],[32,86,5],[63,92,6],[45,94,6],[22,100,5],[78,106,6],[65,117,6],[40,118,5],[93,111,5]];

function Bauble({x,y,size}){
  return <g transform={`translate(${x} ${y}) scale(${size/5})`}>
    <path d="M-2-7H2V-5H3V-4H5V-2H6V3H5V5H3V6H-3V5H-5V3H-6V-2H-5V-4H-3V-5H-2Z" fill="#4b1227"/>
    <path d="M-3-4H3V-3H4V-1H5V3H4V4H2V5H-2V4H-4V3H-5V-1H-4V-3H-3Z" fill="#a61839"/>
    <path d="M-3-3H3V-2H4V1H3V3H1V4H-2V3H-4V0H-3Z" fill="#cd2948"/>
    <path d="M-3-2H0V-1H-2V1H-4V0H-3Z" fill="#ff7673"/>
    <path d="M-2-7H2V-5H-2Z" fill="#c99750"/>
  </g>;
}

function Poinsettia({x,y,size}){
  return <g transform={`translate(${x} ${y}) scale(${size/5})`}>
    <path d="M-1-6H1V-4H2V-2H4V-4H7V-1H5V1H7V4H4V3H2V6H-1V5H-3V3H-6V1H-5V-1H-7V-4H-4V-3H-2V-5H-1Z" fill="#62122a"/>
    <path d="M0-5H1V-2H2V0H0ZM2-1H4V-3H6V-1H5V0H3V1H1ZM2 0H4V1H6V3H4V2H2V1ZM1 0H2V2H1V5H0V3H-1V1ZM0 1H-2V3H-5V1H-3V0H-1ZM0-1H-3V-3H-6V-2H-4V0H-2V1H0Z" fill="#be2949"/>
    <path d="M0-2H1V0H3V1H1V2H-1V1H-2V0H0Z" fill="#eb4c5e"/>
    <path d="M-1-1H1V1H-1Z" fill="#ffcc70"/>
  </g>;
}

export default memo(function ChristmasTree(){
  return <svg viewBox="0 0 112 128" preserveAspectRatio="none" width="100%" height="100%" shapeRendering="crispEdges" aria-hidden="true">
    <path d="M12 116H20V114H92V116H101V119H106V123H98V126H84V128H25V126H11V124H6V120H12Z" fill="#231918" opacity=".55"/>
    <path d="M51 106H61V121H57V123H50V121H48V116H51Z" fill="#43261f"/>
    <path d="M54 110H57V119H54Z" fill="#895439"/>
    {canopy}{needles}
    <path d="M54 19H59V10H54Z" fill="#8c5527"/>
    <g transform="translate(-15 0) scale(1.27 1.20)">
      <path className={styles.treeStarHalo} d="M52 2H60V5H65V12H62V16H50V12H47V5H52Z" fill="#ffd063"/>
      <path d="M54 0H58V4H60V6H65V9H62V11H60V15H57V13H55V15H51V12H52V10H49V9H47V6H52V4H54Z" fill="#9e5b28"/>
      <path d="M55 1H57V5H59V7H63V8H60V10H59V13H57V11H55V12H53V10H54V9H51V7H54V5H55Z" fill="#ffd353"/>
      <path className={styles.treeStarSpark} d="M55 4H57V7H60V9H57V11H55V9H53V7H55Z" fill="#fff5ae"/>
    </g>
    <path d="M57 24H62V25H65V27H67V29H65V30H60V29H53V28H47V27H50V26H55ZM49 43H55V45H62V47H67V49H65V50H59V49H54V47H49V46H44V45H47ZM66 65H73V67H77V70H72V72H66V71H57V70H52V71H46V72H38V70H42V68H53V67H61ZM35 89H45V91H51V93H60V95H70V97H80V99H85V101H77V100H66V98H58V97H51V95H44V93H35V92H29V90H35Z" fill="#8c1933"/>
    <path d="M57 25H62V26H64V28H60V27H53V26H57ZM49 45H55V46H62V47H65V48H60V47H54V46H49ZM66 67H73V68H76V69H70V70H61V69H53V70H45V69H53V68H61ZM35 90H45V92H51V94H60V96H70V98H79V99H69V97H61V96H53V94H45V92H35Z" fill="#d84655"/>
    {lightGroups.map((group,i)=><g key={i} className={styles.treeLights} style={{animationDelay:`${-.73*i}s`,animationDuration:`${2.6+i*.24}s`}}>{group}</g>)}
    {baubles.map(([x,y,size])=><Bauble key={x+"-"+y} x={x} y={y} size={size}/>)}
    {flowers.map(([x,y,size])=><Poinsettia key={x+"-"+y} x={x} y={y} size={size}/>)}
  </svg>;
});
