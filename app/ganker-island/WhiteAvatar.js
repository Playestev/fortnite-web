import styles from "./island.module.css";
import { cleanWardrobe, eyeColors, fabricStyle, hairColors } from "./wardrobe.mjs";

const ink="#30201b", shadow="var(--fit-shadow,#9f9a96)", fold="var(--fit-fold,#c6c0b7)", white="var(--fit-base,#eee9df)", light="var(--fit-light,#fff9ee)";
const skin="#efaa7d", skinDark="#ac6349", skinLight="#ffd0a1";

const cuts=[
  null,
  "M12 15V8H14V5H17V3H22V1H29V2H34V3H38V7H40V13H38V11H35V9H29V8H22V10H17V16H14V15Z",
  "M11 15V9H14V6H17V4H20V2H25V0H32V1H37V3H42V7H39V10H35V12H31V10H26V8H22V10H17V16H14V15Z",
  "M10 16V10H9V7H12V4H16V2H21V1H25V2H28V0H33V2H37V4H40V7H42V11H39V14H36V11H32V9H29V10H24V8H21V10H17V16H14V17Z",
  "M11 24V9H13V5H17V2H23V1H30V2H36V4H39V8H41V14H39V11H35V8H31V7H26V9H21V11H18V17H16V24H14V27H11Z",
];
function Head({back,look}){
  return <>
    <path d="M15 4H19V2H28V3H34V5H37V8H39V13H40V17H42V20H40V23H38V26H35V28H32V30H26V31H20V29H16V26H13V22H10V20H8V15H10V12H12V8H13V5H15Z" fill={ink}/>
    <path d="M16 6H20V4H28V5H34V7H36V10H38V16H39V18H40V19H38V23H36V26H33V28H29V29H21V27H17V25H15V21H11V19H10V16H11V14H14V10H16Z" fill={skin}/>
    <path d="M16 8H20V6H28V7H33V9H35V11H30V10H24V9H20V11H16ZM34 18H38V20H35Z" fill={skinLight}/>
    <path d="M14 13H16V18H18V22H20V25H24V27H31V28H29V29H21V27H17V25H15V21H13V19H15Z" fill={skinDark}/>
    <path d="M11 16H14V17H15V20H12V19H11Z" fill={skinLight}/>
    <path d="M12 17H14V19H12Z" fill={skinDark}/>
    {back?<path d="M20 24H24V25H30V24H33V27H29V28H22V27H20Z" fill={skinDark}/>:<>
      <path d="M22 12H27V13H22ZM34 12H37V13H34Z" fill="#783d2d"/>
      <path d="M23 14H26V18H23ZM35 14H37V17H35Z" fill={ink}/>
      {look.eyes!==0&&<path d="M23 15H25V17H23ZM35 15H36V17H35Z" fill={eyeColors[look.eyes][1]}/>}
      <path d="M33 17H35V19H37V20H33Z" fill={skinDark}/>
      <path d="M28 21H33V22H35V23H32V24H29V23H28Z" fill="#713a2d"/>
      <g className={styles.mouthFrame}><path d="M28 21H35V23H33V25H30V24H28Z" fill="#592b24"/><path d="M29 22H33V23H29Z" fill={light}/></g>
    </>}
    {look.haircut>0&&<>
      <path d={cuts[look.haircut]} fill={hairColors[look.hairTone][1]} stroke={ink} strokeWidth=".7"/>
      <path d="M15 8H18V6H22V4H28V3H32V4H28V5H24V7H20V8H18V10H15Z" fill={hairColors[look.hairTone][2]}/>
      {back&&<path d="M15 12H37V18H35V22H31V25H22V23H18V20H15Z" fill={hairColors[look.hairTone][1]}/>}
    </>}
  </>;
}

function Torso({back,kind}){
  if(kind!==0)return <>
    <path d="M17 27H21V26H31V27H35V29H37V34H35V41H34V45H32V47H16V46H14V43H13V34H11V30H14V28H17Z" fill={ink}/>
    <path d="M17 29H21V28H31V29H34V31H35V34H33V41H32V45H16V43H15V34H13V31H16V29Z" fill={white}/>
    <path d="M15 35H18V38H19V42H23V45H16V43H15ZM30 36H33V43H31V45H28V44H30Z" fill={fold}/>
    {kind===1?<path d="M21 28V30H23V32H28V31H31V28H29V30H23V28ZM16 43H32V45H16Z" fill={shadow}/>:<>
      <path d="M19 28H22V30H28V29H32V31H30V33H23V32H20Z" fill={shadow}/>
      <path d="M24 32H25V37H24ZM28 32H29V36H28ZM20 40H29V43H20Z" fill={light}/>
    </>}
  </>;
  return <>
    <path d="M18 26H22V28H30V26H33V28H36V31H38V35H40V40H38V45H34V47H24V46H21V48H16V46H11V44H7V40H9V36H11V32H14V29H18Z" fill={ink}/>
    <path d="M18 28H22V30H29V28H33V30H35V33H37V37H38V40H36V44H33V45H24V44H20V46H17V44H12V42H9V40H11V36H13V32H15V30H18Z" fill={white}/>
    <path d="M12 36H15V38H18V40H22V42H25V44H20V46H17V44H12V42H9V40H11V38H12Z" fill={shadow}/>
    <path d="M16 31H19V32H23V34H27V36H31V38H33V40H30V39H26V37H22V35H18V34H15V32H16Z" fill={back?fold:shadow}/>
    <path d="M14 36H17V37H20V39H24V41H27V43H24V42H21V40H17V39H14Z" fill={light}/>
    <path d="M23 30H29V29H33V31H31V33H28V32H24Z" fill={light}/>
    <path d="M34 36H36V38H37V41H35V44H31V42H33V39H34Z" fill={fold}/>
    <path d="M15 43H16V45H15ZM18 44H19V46H18ZM24 43H25V45H24ZM29 44H30V46H29ZM33 43H34V45H33Z" fill={light}/>
  </>;
}

function Arm({far=false,seated=false}){
  return <g transform={far?"translate(48 0) scale(-1 1)":undefined}>
    <path d="M14 29H18V32H19V35H17V40H16V43H15V46H10V45H8V41H9V37H10V33H12V30H14Z" fill={ink}/>
    <path d="M14 31H17V33H18V35H16V39H10V36H11V33H13V31Z" fill={white}/>
    <path d="M11 37H16V40H10V39H11Z" fill={shadow}/>
    <path d={seated?"M10 39H15V42H18V44H20V47H16V46H13V44H11V42H10Z":"M10 40H15V43H14V45H10V44H9V42H10Z"} fill={skin}/>
    <path d={seated?"M17 45H20V47H16V46H15V45Z":"M10 43H12V45H10Z"} fill={skinDark}/>
  </g>;
}
function Shoe({x,y,look}){
  return <g transform={`translate(${x} ${y})`} style={fabricStyle(look,"shoe")}>
    <path d="M1 0H7V2H9V4H11V8H0V7H-1V3H1Z" fill={ink}/>
    <path d="M2 1H7V3H9V4H10V6H0V4H2Z" fill={white}/>
    <path d="M4 2H7V3H9V4H6V5H3V4H4Z" fill={light}/>
    <path d="M0 6H10V7H0Z" fill={shadow}/>
    {look.shoeStyle===1?<path d="M1-2H7V1H1Z" fill={fold} stroke={ink} strokeWidth=".65"/>:
      look.shoeStyle===2?<path d="M2 3H8V4H2Z" fill={shadow}/>:null}
  </g>;
}
function Shin({x,y,look}){
  return <g transform={`translate(${x} ${y})`}>
    <path d="M0 0H9V8H8V11H0V9H-1V3H0Z" fill={ink}/>
    <path d="M1 0H8V8H7V10H1V8H0V3H1Z" fill={fold}/>
    <path d="M2 1H5V6H4V8H2Z" fill={white}/>
    {look.pantsStyle===1?<path d="M0 7H8V9H0Z" fill={shadow}/>:look.pantsStyle===2?<path d="M3 3H8V6H3Z" fill={shadow}/>:null}
    <Shoe x={0} y={8} look={look}/>
  </g>;
}
function StandingLeg({side,walking,look}){
  const near=side==="near";
  return <g className={near?styles.nearLeg:styles.farLeg} style={{transformOrigin:near?"20px 44px":"28px 44px"}}>
    <g transform={near?"translate(15 43)":"translate(24 43)"}>
      <path d="M0 0H11V3H10V9H9V12H0V10H-1V4H0Z" fill={ink}/>
      <path d="M1 1H10V4H9V9H8V11H1V9H0V5H1Z" fill={near?white:fold}/>
      <path d="M3 4H6V9H5V10H3Z" fill={near?fold:shadow}/>
    </g>
    <g className={walking?(near?styles.nearKnee:styles.farKnee):undefined} style={{transformOrigin:near?"19px 54px":"28px 53px"}}>
      <Shin x={near?15:24} y={near?53:52} look={look}/>
    </g>
  </g>;
}
function SeatedLegs({thigh,shin,look}){
  const knee=44+thigh;
  return <>
    <path d="M11 43H36V45H34V46H13V45H11Z" fill="#352324" opacity=".3"/>
    <g transform={`translate(0 44) scale(1 ${thigh/6})`}>
      <path d="M15-1H32V0H35V2H37V6H27V5H21V6H10V3H12V1H15Z" fill={ink}/>
      <path d="M15 0H32V1H34V3H36V5H28V4H20V5H12V3H14V1H15Z" fill={white}/>
      <path d="M12 4H20V5H12ZM28 4H36V5H28Z" fill={shadow}/>
    </g>
    <g transform={`translate(0 ${knee}) scale(1 ${shin/16})`}>
      <Shin x={11} y={0} look={look}/><Shin x={27} y={0} look={look}/>
    </g>
  </>;
}

export default function WhiteAvatar({back,west,walking,talking,seated,seatedPose,wardrobe}){
  const look=cleanWardrobe(wardrobe);
  const thigh=seatedPose?44*98/942*seatedPose.thighScale:5;
  const shin=seatedPose?44*282/942*seatedPose.shinScale:15;
  return <svg className={styles.walker} data-walking={walking||undefined} data-talking={talking||undefined}
    viewBox={`4 0 40 ${seated?44+thigh+shin:73}`} preserveAspectRatio={seated?"none":"xMidYMid meet"}
    width="100%" height="100%" aria-hidden="true" shapeRendering="crispEdges">
    <g transform={west?"translate(48 0) scale(-1 1)":undefined}>
      <g className={styles.walkBob} style={fabricStyle(look,"shirt")}>
        <g style={fabricStyle(look,"pants")}>
          {seated?<SeatedLegs thigh={thigh} shin={shin} look={look}/>:<g transform="translate(0 -5.16) scale(1 1.12)"><StandingLeg side="far" walking={walking} look={look}/><StandingLeg side="near" walking={walking} look={look}/></g>}
        </g>
        <g className={styles.farArm} style={{transformOrigin:"32px 31px"}}><Arm far seated={seated}/></g>
        <Torso back={back} kind={look.shirtStyle}/>
        <g className={styles.nearArm} style={{transformOrigin:"15px 32px"}}><Arm seated={seated}/></g>
        <Head back={back} look={look}/>
      </g>
    </g>
  </svg>;
}
