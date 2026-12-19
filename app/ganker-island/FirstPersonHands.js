import { accessoryDefaultColor } from "./accessories.mjs";
import { fashionItem,fashionPalette } from "./fashionCatalog.mjs";
import { shade,wardrobeForRender } from "./wardrobe.mjs";
import { firstPersonGesture } from "./firstPersonEmote.mjs";
import { cleanTicket } from "./venuePlans.mjs";
import { FiestaItem } from "./FiestaUI";
import { drinkable } from "./fiestaCatalog.mjs";
import styles from "./island.module.css";
import fiesta from "./fiesta.module.css";

export function handStyle(value){
  const a=wardrobeForRender(value),top=fashionItem("tx",a.ct,a.body);
  const palette=fashionPalette(top,a.cm&1?a.tc:null);
  const skin=a.sk,base=top?.detail==="varsity"?palette.secondary:palette?.base??a.tc;
  return {skin,highlight:shade(skin,1.16),warm:shade(skin,.77),outline:shade(skin,.47),
    sleeve:base,high:shade(base,1.22),dark:shade(base,.67),trim:palette?.trim??shade(base,.78),
    long:top?.fit==="long"||top?.detail==="hood"||["long","off","jacket","puff"].includes(top?.sleeve),
    bare:["bare","straps"].includes(top?.sleeve), asym:top?.neck==="asym",
    detail:top?.detail??top?.pattern, patternColor:palette?.secondary??shade(base,.73),
    watch:a.wr??0,ring:a.rg??0,metal:a.jc??accessoryDefaultColor("wr",a.wr),
    tie:a.hd===6?a.yc??accessoryDefaultColor("hd",6):null};
}

function Jewelry({look,right}){
  const {watch,ring,metal,tie}=look;
  if(!right&&!tie)return null;
  const light=shade(metal,1.35),dark=shade(metal,.52);
  return <>
    {(!right&&tie||right&&watch>0)&&<>
      <path d="M22 16H25V20H30V23H34V27H29V24H25V21H21V18Z" fill={right?watch===5?"#26242e":dark:shade(tie,.62)}/>
      <path d="M22 16H25V20H30V24H34V26H29V23H25V19H22Z" fill={!right?tie:watch===2?"#eee2cf":watch===5?"#423947":metal}/>
      {!right&&<path d="M25 20H28V18H30V22H32V24H28V23H25Z" fill={shade(tie,1.25)}/>}
      {right&&watch<4&&<path d="M22 16H24V18H22ZM25 20H27V22H25ZM30 23H32V25H30Z" fill={watch===2?"#fff8ee":watch===3?"#f3fbff":light}/>}
      {right&&watch>=4&&<>
        <path d={watch===4?"M25 17H31V19H33V24H31V26H25V24H23V19H25Z":"M23 18H32V26H23Z"} fill={dark}/>
        <path d={watch===4?"M25 18H31V20H32V23H31V25H25V23H24V20H25Z":"M24 19H31V25H24Z"} fill={metal}/>
        <path d="M26 20H30V24H26Z" fill="#faf0d7"/><path d="M27 20H28V22H30V23H27Z" fill="#453847"/>
        <path d="M25 19H27V20H25Z" fill={light}/>
      </>}
    </>}
    {right&&ring>0&&<>
      <path d="M39 9H41V11H43V13H41V12H39Z" fill={dark}/><path d="M39 9H41V11H42V12H40V11H39Z" fill={metal}/>
      {ring>1&&<path d="M40 8H42V11H39V9H40Z" fill={ring===2?"#dcfaff":"#fff2d9"}/>}
      <path d="M40 9H41V10H40Z" fill={light}/>
    </>}
  </>;
}

function Hand({look,right}){
  const {skin,highlight,warm,outline,sleeve,high,dark,trim,long,bare,detail}=look;
  return <>
    <path d="M0 29H5V24H10V19H16V14H20V8H24V4H32V2H39V5H44V9H48V18H45V23H40V27H34V30H30V34H25V38H0Z" fill={outline}/>
    <path d="M0 30H6V25H11V21H16V16H20V13H24V17H29V22H34V26H31V30H27V35H23V38H0Z" fill={skin}/>
    <path d="M0 34H9V29H15V24H21V20H24V24H29V28H26V34H22V38H0Z" fill={warm}/>
    {!bare&&(!look.asym||right)&&<>
      <path d={long?"M1 29H7V24H13V18H18V15H22V17H25V20H29V23H33V26H31V30H28V35H24V38H0V30Z":"M0 32H7V27H11V24H17V26H21V30H25V33H27V35H23V38H0Z"} fill={dark}/>
      <path d={long?"M0 30H6V25H11V21H16V16H20V13H24V17H29V22H34V26H31V30H27V35H23V38H0Z":"M0 32H7V28H12V24H17V26H22V31H27V35H23V38H0Z"} fill={sleeve}/>
      <path d={long?"M0 33H8V28H13V24H18V19H21V15H23V18H20V22H16V27H11V31H6V35H0Z":"M0 34H7V29H12V25H16V26H13V30H9V34H5V37H0Z"} fill={high}/>
      <path d="M0 37H9V35H16V32H21V30H25V33H23V38H0Z" fill={dark}/>
      <path d={long?"M20 14H23V17H27V21H31V24H34V26H31V24H27V21H24V18H20Z":"M15 22H18V25H22V28H25V31H23V29H19V26H15Z"} fill={trim}/>
      {/college|stripe|rib|varsity|sport|tweed|checks|horizontal|vertical/.test(String(detail))&&<path d="M4 33H7V29H10V32H7V35H4ZM12 26H15V23H17V26H15V28H12ZM21 35H23V32H25V35H23V37H21Z" fill={look.patternColor}/>}
      {long&&<path d="M20 17H23V19H26V21H29V24H33V26H31V28H28V25H25V22H22V20H20Z" fill={trim}/>}
    </>}
    <path d="M22 14H24V9H27V6H33V4H38V6H43V10H46V17H43V21H39V25H34V27H30V24H26V21H22Z" fill={skin}/>
    <path d="M25 14H27V10H31V7H36V6H39V9H37V11H33V14H30V18H26Z" fill={highlight}/>
    <path d="M42 10H45V16H43V20H39V24H34V26H30V23H34V21H38V18H42ZM33 14H37V12H41V14H38V16H34Z" fill={warm}/>
    <path d="M29 9H31V8H34V9H32V11H29ZM36 9H38V8H40V10H36Z" fill={highlight}/>
    <Jewelry look={look} right={right}/>
  </>;
}

const handTransform=state=>state?{transform:`translate(${state.x}%,${state.y}%) rotate(${state.roll}deg) scale(${state.size})`}:undefined;

function PartnerGrip({look,left,opacity}){
  return <svg className={styles.firstPartnerGrip} data-left={left||undefined} style={{opacity}} viewBox="0 0 50 38" shapeRendering="crispEdges">
    <g transform={left?"translate(50 0) scale(-1 1)":undefined}>
      <path d="M50 11H43V10H35V8H27V10H22V12H18V10H13V13H10V17H8V22H10V26H14V29H22V27H28V25H35V23H42V25H50Z" fill={look.outline}/>
      <path d="M50 13H42V12H34V10H28V12H23V14H18V12H14V15H11V21H13V25H16V27H21V25H28V23H34V21H42V23H50Z" fill={look.skin}/>
      <path d="M25 13H30V11H34V14H31V16H27V20H23V22H21V24H17V22H19V19H22V16H25ZM12 17H15V20H12Z" fill={look.highlight}/>
      {!look.bare&&<path d="M50 13H42V12H34V21H42V23H50ZM35 12H38V14H44V16H50V19H44V17H38V15H35Z" fill={look.sleeve}/>}
      <path d="M12 24H16V26H22V24H29V22H34V23H28V25H22V27H16V25H12Z" fill={look.warm}/>
    </g>
  </svg>;
}

export default function FirstPersonHands({walking,avatar,emote,partner,held=null,ticket=null,reduced=false,laughLabel="¡Ja, ja!"}){
  const look=handStyle(avatar),gesture=firstPersonGesture(emote,reduced);
  const striking=emote?.id==="pinata",item=striking?{kind:"stick",style:0}:held;
  const eating=emote?.id==="eat",p=emote?.progress??0,stroke=striking?Math.sin(p*Math.PI):0;
  const giving=emote?.id==="give"||emote?.id==="receive",extend=giving?Math.sin(p*Math.PI)**.82:0;
  const bite=eating?Math.min(1,p/.29,(1-p)/.36):0;
  const motion=striking?{transform:`translate(${-62*stroke}%,${-48*stroke}%) rotate(${-68*stroke}deg)`}:
    eating?{transform:`translate(${-79*bite}%,${-77*bite}%) rotate(${-(drinkable(item)?35:19)*bite}deg)`}:
    giving?{transform:`translate(${-61*extend}%,${-48*extend}%) rotate(${-10*extend}deg)`}:handTransform(gesture?.right);
  return <div className={styles.firstPersonHands} data-walking={!gesture&&!striking&&!eating&&!giving&&walking||undefined} aria-hidden="true">
    {cleanTicket(ticket)?<div className={`${styles.firstLeftHand} ${styles.leftWithTicket}`} style={handTransform(gesture?.left)}>
      <FiestaItem item={{kind:"ticket",style:ticket}} size={180} className={fiesta.firstItem} angle={.16} grip/>
      <svg viewBox="0 0 50 38" shapeRendering="crispEdges"><Hand look={look}/></svg>
      <svg viewBox="0 0 50 38" shapeRendering="crispEdges" data-grip-fingers="true"><path d="M27 15H34V17H36V20H30V19H27Z" fill={look.warm}/><path d="M28 15H33V17H32V18H28Z" fill={look.highlight}/></svg>
    </div>:<svg className={styles.firstLeftHand} style={handTransform(gesture?.left)} viewBox="0 0 50 38" shapeRendering="crispEdges"><Hand look={look}/></svg>}
    <div className={styles.firstRightHand} style={motion}>
      {item&&<FiestaItem item={item} size={174} className={fiesta.firstItem} angle={.16} grip burst={emote?.id==="sparkWave"}/>}
      <svg viewBox="0 0 50 38" shapeRendering="crispEdges"><g transform="translate(50 0) scale(-1 1)"><Hand look={look} right/></g></svg>
      {item&&item.kind!=="stick"&&item.kind!=="gift"&&<svg data-grip-fingers="true" viewBox="0 0 50 38" shapeRendering="crispEdges">
        <path d="M12 13H17V14H20V17H18V19H14V18H11V15H12Z" fill={look.outline}/>
        <path d="M12 15H15V14H17V15H19V17H17V18H14V17H12Z" fill={look.skin}/>
        <path d="M12 15H15V14H17V15H16V16H12Z" fill={look.highlight}/>
      </svg>}
      {eating&&!drinkable(item)&&p>.29&&p<.78&&<i className={fiesta.crumb} style={{left:`${26-16*p}%`,top:`${30-34*p}%`,opacity:1-(p-.29)*1.65}}/>}
    </div>
    {gesture?.grip&&partner&&<PartnerGrip look={handStyle(partner)} {...gesture.grip}/>}
    {gesture?.heart!=null&&<span className={styles.firstGestureHeart} style={{opacity:1-gesture.heart*.82,
      transform:`translate(${gesture.heart*90}%,-${gesture.heart*115}%) scale(${.84+gesture.heart*.48})`}}>♥</span>}
    {gesture?.laugh>0&&<span className={styles.firstGestureLaugh} style={{opacity:gesture.laugh}}>{laughLabel}</span>}
  </div>;
}
