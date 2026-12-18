import { useId } from "react";
import styles from "./island.module.css";

const pieces = {
  body: "375,25 812,25 812,626 676,626 651,808 649,963 661,1008 376,1008 395,947 389,808 410,626 210,626 210,25",
  seatedUpper: "210,560 812,560 812,1035 654,1035 654,979 373,979 373,1040 210,1040",
  leftArm: "210,626 407,626 406,750 375,801 375,948 357,1045 210,1045",
  rightArm: "675,626 820,626 820,1045 660,1045 653,936 650,812",
  leftThigh: "375,977 522,978 520,1095 475,1162 348,1162 349,1070",
  leftShin: "348,1149 475,1149 469,1232 470,1480 265,1480 269,1257",
  rightThigh: "517,978 662,977 687,1162 518,1162",
  rightShin: "519,1149 687,1149 761,1480 507,1480",
};
const joints = {
  leftArm: "372px 666px", rightArm: "675px 667px",
  leftThigh: "450px 1004px", rightThigh: "582px 1004px",
  leftShin: "404px 1157px", rightShin: "587px 1157px",
};

// Draw the seated face straight on, with equal eyes and visible cheeks.
// The original neckline, arms and turquoise chest design remain the PNG.
function SeatedFrontFace(){
  return <g shapeRendering="crispEdges">
    <path d="M313 282H334V246H357V209H390V195H646V213H680V242H708V281H728V401H711V454H687V495H659V524H624V550H575V578H451V554H405V529H372V499H343V456H321V413H305V329H313Z" fill="#211922"/>
    <path d="M351 278H677V321H697V395H678V447H654V485H624V511H590V537H436V513H402V488H371V448H354V400H331V337H351Z" fill="#ce896a"/>
    <path d="M369 268H646V289H669V337H682V398H660V441H636V477H607V505H573V528H452V508H421V484H392V444H372V400H350V338H369Z" fill="#f4b388"/>
    <path d="M399 284H629V312H653V352H635V334H572V322H456V334H395V352H374V320H399Z" fill="#ffcd9e"/>
    <path d="M316 268H300V205H319V158H345V123H381V98H420V67H468V49H553V62H594V78H627V95H663V81H690V109H711V144H731V175H753V212H739V251H713V285H685V311H654V293H626V259H592V237H553V218H490V230H454V246H422V272H390V296H353V322H332V292H316Z" fill="#151722"/>
    <path d="M324 209H344V173H368V141H405V117H441V91H482V75H554V85H583V98H546V109H500V122H456V144H416V160H383V186H359V219H340V251H324Z" fill="#383d51"/>
    <path d="M444 155H490V137H538V119H589V108H624V118H665V108H686V129H665V145H611V137H585V149H532V165H490V183H457V205H430V187H444Z" fill="#4e5065"/>
    <path d="M520 184H566V170H610V180H639V194H689V181H715V167H729V199H710V217H662V225H631V208H599V195H563V204H520Z" fill="#34384a"/>
    <path d="M390 341H466V357H397V351H390ZM553 341H629V351H622V357H553Z" fill="#482a29"/>
    <path d="M397 371H470V412H397ZM550 371H623V412H550Z" fill="#fff0dc"/>
    <path d="M428 372H462V412H428ZM556 372H590V412H556Z" fill="#202533"/>
    <path d="M431 373H445V386H431ZM559 373H573V386H559Z" fill="#83d3d2"/>
    <path d="M498 391H521V419H537V434H492V424H498Z" fill="#d78969"/>
    <path d="M372 412H396V440H417V461H440V472H466V453H490V447H530V453H553V472H582V461H607V440H628V413H648V448H636V482H612V511H581V532H552V548H463V532H435V513H405V491H385V464H372Z" fill="#713e2d"/>
    <path d="M457 467H566V488H549V500H476V490H457Z" fill="#3b2021"/>
    <path d="M473 469H552V482H473Z" fill="#fff2dc"/>
    <path d="M481 515H542V527H481Z" fill="#9d5b40"/>
  </g>;
}

function SeatedLegs(){
  return <g shapeRendering="crispEdges">
    <path d="M348 939H387V925H651V939H684V952H651V961H391V952H348Z" fill="#241923" opacity=".38"/>
    <path d="M391 927H631V948H653V961H670V982H685V1028H677V1062H661V1091H641V1260H664V1284H695V1312H710V1348H546V1337H530V1268H545V1095H535V1072H495V1094H481V1269H492V1337H477V1348H307V1331H297V1307H316V1279H352V1258H373V1092H349V1072H335V1026H344V986H365V957H391Z" fill="#151724"/>
    <path d="M390 946H629V961H648V977H663V999H672V1028H656V1060H635V1076H553V1060H533V1042H493V1061H474V1077H378V1060H362V1040H349V1010H365V982H390Z" fill="#394259"/>
    <path d="M389 972H433V960H480V972H499V996H481V1026H461V1046H392V1031H373V1000H389ZM547 969H597V975H637V992H654V1024H637V1046H562V1030H543V1006H533V984H547Z" fill="#59647c"/>
    <path d="M392 1034H459V1048H441V1061H392ZM559 1034H635V1050H621V1063H569Z" fill="#30384c"/>
    <path d="M386 1080H466V1112H455V1177H447V1248H385V1219H379V1121H386ZM558 1080H630V1111H622V1177H617V1248H550V1219H555V1122H558Z" fill="#293146"/>
    <path d="M389 1093H441V1111H433V1151H417V1213H399V1232H386V1172H389ZM564 1093H608V1110H602V1155H583V1205H570V1227H552V1171H559V1121H564Z" fill="#546078"/>
    <path d="M382 1231H452V1264H468V1285H482V1331H316V1308H333V1288H359V1274H382ZM548 1231H619V1263H644V1279H669V1293H693V1331H544V1314H537V1273H548Z" fill="#354057"/>
    <path d="M385 1241H441V1265H454V1283H437V1294H390V1308H344V1294H369V1281H385ZM553 1241H613V1265H635V1282H660V1296H641V1309H576V1295H550V1276H553Z" fill="#657088"/>
    <path d="M365 1298H405V1308H389V1320H337V1310H365ZM584 1298H635V1308H665V1320H570V1309H584Z" fill="#778298"/>
    <path d="M315 1324H483V1338H315ZM544 1324H695V1338H544Z" fill="#1c2638"/>
  </g>;
}

export default function ReferenceSprite({ west, walking, talking, seated, seatedPose }) {
  const uid = useId();
  const draw = (name) => <image href="/ganker-island/playestev-reference.png" width="1038" height="1516" clipPath={`url(#${uid}-${name})`} />;
  const thigh=seatedPose?.thighScale??1, shin=seatedPose?.shinScale??1;
  const bend=970+98*thigh, seatedHeight=942+98*thigh+282*shin;
  return (
    <svg className={styles.walker} data-walking={walking || undefined} data-talking={talking || undefined} viewBox={seated?`220 28 590 ${seatedHeight}`:"212 28 602 1476"} preserveAspectRatio={seated?"none":"xMidYMid meet"} width="100%" height="100%" aria-hidden="true">
      <defs>
        {Object.entries(pieces).map(([name, points]) => <clipPath key={name} id={`${uid}-${name}`}><polygon points={points}/></clipPath>)}
        {seated&&<>
          <clipPath id={`${uid}-seatHips`}><rect width="1038" y="900" height="72"/></clipPath>
          <clipPath id={`${uid}-seatThighs`}><rect width="1038" y="969" height="101"/></clipPath>
          <clipPath id={`${uid}-seatShins`}><rect width="1038" y="1068" height="284"/></clipPath>
        </>}
      </defs>
      <g transform={west ? "translate(1026 0) scale(-1 1)" : undefined}>
        {seated ? <>
          <g clipPath={`url(#${uid}-seatHips)`}><SeatedLegs/></g>
          <g transform={`translate(0 970) scale(1 ${thigh}) translate(0 -970)`}>
            <g clipPath={`url(#${uid}-seatThighs)`}><SeatedLegs/></g>
          </g>
          <g transform={`translate(0 ${bend}) scale(1 ${shin}) translate(0 -1068)`}>
            <g clipPath={`url(#${uid}-seatShins)`}><SeatedLegs/></g>
          </g>
          {draw("seatedUpper")}
          <SeatedFrontFace/>
        </> : !walking ? <image href="/ganker-island/playestev-reference.png" width="1038" height="1516" /> : <>
          <g className={styles.farArm} style={{ transformOrigin: joints.rightArm }}>{draw("rightArm")}</g>
          <g className={styles.farLeg} style={{ transformOrigin: joints.rightThigh }}>
            {draw("rightThigh")}<g className={styles.farKnee} style={{ transformOrigin: joints.rightShin }}>{draw("rightShin")}</g>
          </g>
          <g className={styles.nearLeg} style={{ transformOrigin: joints.leftThigh }}>
            {draw("leftThigh")}<g className={styles.nearKnee} style={{ transformOrigin: joints.leftShin }}>{draw("leftShin")}</g>
          </g>
          {draw("body")}
          <g className={styles.nearArm} style={{ transformOrigin: joints.leftArm }}>{draw("leftArm")}</g>
        </>}
        <g className={styles.mouthFrame} transform={seated?"translate(-52 -1)":undefined}>
          <path fill="#512c25" d="M512 463H629V502H613V520H542V501H512Z"/>
          <path fill="#fff0d9" d="M545 480H612V493H545Z"/>
          <path fill="#b36660" d="M555 505H601V514H555Z"/>
        </g>
      </g>
    </svg>
  );
}
