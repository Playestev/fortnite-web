// Each layer uses whole-pixel coordinates so the edges stay crisp at preview size.
const ink = "#141724";
const skin = "#f3b18d";
const shade = "#cb7f64";
const light = "#ffd5a7";
const hairTone = ["#302321", "#171823", "#66392a", "#392735", "#503126", "#47352e"];
const hairline = [
  "M12 18V11H14V8H19V5H30V7H36V12H39V18H35V14H18V19Z",
  "M11 20V12H14V8H18V5H22V3H33V5H37V8H40V12H42V19H39V22H36V17H33V14H28V11H21V12H17V16H15V20Z",
  "M9 30V15H12V9H16V6H22V4H32V6H37V9H40V13H42V31H36V17H31V12H20V14H16V20H14V30Z",
  "M10 23V14H13V9H17V6H25V4H33V7H37V10H41V16H43V20H45V32H40V29H38V19H34V14H30V11H21V13H17V17H15V23Z",
  "M10 20V15H8V10H11V7H15V4H20V6H23V3H29V5H34V4H38V7H41V11H43V17H40V20H36V17H31V13H25V15H21V12H18V16H15V20Z",
  "M12 17V12H15V9H18V7H23V6H33V8H37V11H40V17H37V13H33V11H22V12H17V17Z",
];
const tops = [
  ["#1e263b","#414d66","#13b8ac","#69f0dd"], ["#1c345c","#426aca","#7ac9f1","#b8ebff"],
  ["#652b48","#a54356","#f0a16e","#ffd8a5"], ["#493664","#795eb3","#b292ef","#e9d8ff"],
  ["#724a37","#ac783d","#e6b95c","#fff1a6"],
];
const bottoms = [
  ["#263c59","#436892","#719cc4"], ["#222638","#3c4359","#677287"], ["#624938","#976d4e","#c99f74"],
  ["#2a4b40","#467763","#7fb196"], ["#633041","#984357","#cb7585"],
];
const footwear = [
  ["#455161","#c7dce3","#f9fffa"], ["#232839","#434a60","#858da5"], ["#60283d","#be4b5d","#f78284"],
  ["#51382e","#875745","#bd8661"], ["#224839","#3b8a65","#9bdf9c"],
];
const shape = (d, fill = ink) => ({ d, fill });

// Match the top of each hairstyle to the shared crown line without moving the face.
const crownStarts = [5, 3, 4, 4, 3, 6];
function alignCrown(path, hair) {
  const top = crownStarts[hair];
  const hairlineY = 14;
  const yTo = (y) => y >= hairlineY ? y : Math.round(1 + (y - top) * (hairlineY - 1) / (hairlineY - top));
  return path.replace(/M(\d+) (\d+)|V(\d+)/g, (_, x, y, v) =>
    x === undefined ? `V${yTo(+v)}` : `M${x} ${yTo(+y)}`);
}
export const pixelHeight = 73;
function tailoredPixel({ d, fill }, part) {
  const torsoLine = (y) => y <= 31 ? y - 1 : Math.round(30 + (y - 31) * 1.12);
  const legLine = (y) => y <= 45 ? torsoLine(y) : Math.round(46 + (y - 45) * 1.42);
  const yTo = part.endsWith("Leg") ? legLine : torsoLine;
  const scale = part === "head" ? .79 : part === "torso" ? .88 : 1;
  const shift = part === "nearArm" ? 1 : part === "farArm" ? -1 : 0;
  const xTo = (x) => Math.round(25 + (x - 25) * scale + shift);
  return {
    fill,
    d: d.replace(/M(\d+) (\d+)|H(\d+)|V(\d+)/g, (_, x, y, hx, vy) =>
      x !== undefined ? `M${xTo(+x)} ${yTo(+y)}` : hx !== undefined ? `H${xTo(+hx)}` : `V${yTo(+vy)}`),
  };
}
export function pixelLayers({ hair, shirt, pants, shoes, character }, back = false) {
  const [cloth, clothLight, trim, trimLight] = tops[shirt];
  const [leg, legMid, legLight] = bottoms[pants];
  const [sole, boot, bootLight] = footwear[shoes];
  const named = character === "playestev";
  return [
    ["farArm", [
      shape("M33 31H39V33H42V36H43V43H44V48H42V50H37V48H35V43H34Z"),
      shape("M35 33H39V35H41V42H36Z", trim),
      shape("M38 35H40V39H41V40H38Z", trimLight),
      shape("M36 41H42V43H36Z", clothLight),
      shape("M37 43H42V46H43V48H39V49H38V47H37Z", skin),
      shape("M40 46H42V49H39V47H40Z", shade),
    ]],
    ["farLeg", [
      shape("M24 44H34V50H35V55H36V57H39V58H41V62H26V61H25V57H26V51H24Z"),
      shape("M26 45H33V51H34V55H35V57H27V52H26Z", legMid),
      shape("M30 50H32V54H31V56H28V53H30Z", legLight),
      shape("M27 57H34V58H37V59H39V61H27Z", boot),
      shape("M28 58H32V59H36V60H31V59H28Z", bootLight),
      shape("M27 61H40V62H27Z", sole),
    ]],
    ["nearLeg", [
      shape("M13 43H25V48H23V50H21V53H19V56H21V58H22V62H8V61H7V58H8V56H10V52H11V48H13Z"),
      shape("M14 45H24V47H22V49H20V52H18V55H12V52H13V48H14Z", legMid),
      shape("M15 47H19V48H17V50H16V52H13V50H14V48H15Z", legLight),
      shape("M14 52H16V54H18V55H12V54H14Z", leg),
      shape("M10 56H17V57H19V58H20V61H9V58H10Z", boot),
      shape("M12 57H17V59H12V60H10V59H11V58H12Z", bootLight),
      shape("M9 61H21V62H9Z", sole),
    ]],
    ["torso", [
      shape("M16 29H31V30H36V32H39V39H37V42H35V46H33V48H15V47H13V42H11V35H13V32H16Z"),
      shape("M17 31H31V32H35V34H37V38H35V41H33V45H31V46H16V44H15V41H13V36H15V33H17Z", cloth),
      shape("M16 33H19V35H22V37H29V35H32V33H35V36H33V38H30V40H22V39H19V37H16Z", trim),
      shape("M19 35H22V37H29V36H32V37H29V39H22V38H19Z", trimLight),
      shape("M16 40H19V41H22V43H18V42H16ZM33 39H35V41H32V43H29V41H31V40H33Z", clothLight),
      shape(back ? "M23 40H29V42H23Z" : "M23 40H27V42H25V43H23Z", trim),
      shape("M17 44H21V45H31V46H17Z", clothLight),
    ]],
    ["nearArm", [
      shape("M11 32H16V33H18V37H17V40H15V44H14V46H15V49H13V50H7V49H5V45H6V42H7V38H8V34H11Z"),
      shape("M11 34H15V35H16V37H15V40H8V38H9V35H11Z", trim),
      shape("M11 35H14V37H12V39H9V37H10V35H11Z", trimLight),
      shape("M8 39H15V42H8Z", clothLight),
      shape("M8 42H13V44H12V47H13V49H8V48H6V46H7V44H8Z", skin),
      shape("M7 47H9V48H13V49H8V48H7Z", shade),
    ]],
    ["head", [
      shape("M15 11H34V13H38V17H41V25H39V29H35V32H30V34H22V32H17V30H14V26H11V20H13V15H15Z"),
      shape("M15 15H35V17H38V21H40V24H38V28H34V30H30V32H22V30H18V28H16V25H13V21H15Z", back ? hairTone[hair] : skin),
      ...(back ? [
        shape("M34 21H39V26H36V28H34Z", shade),
        shape("M22 30H31V33H23Z", skin),
        shape("M18 19H20V25H24V28H20V26H18Z", "#121522"),
      ] : [
        shape("M16 20H19V26H22V29H31V27H35V29H31V32H22V30H18V27H16Z", shade),
        shape("M20 15H32V17H35V20H32V19H23V22H20Z", light),
        shape("M22 19H27V20H22ZM31 19H36V20H31Z", "#5b372f"),
        shape("M23 21H28V24H23ZM32 21H37V24H32Z", "#fff1e2"),
        shape("M25 21H28V24H25ZM34 21H37V24H34Z", ink),
        shape("M25 21H26V22H25ZM34 21H35V22H34Z", "#9ac4d2"),
        shape("M29 22H31V25H33V26H29Z", "#e79a78"),
        ...(named ? [
          shape("M18 24H20V27H23V29H28V27H34V26H37V29H34V31H30V33H23V31H20V29H18Z", "#704839"),
          shape("M25 26H34V28H32V29H27V28H25Z", "#54322e"),
          shape("M27 27H33V28H27Z", "#fff3df"),
          shape("M28 30H32V31H28Z", "#a77356"),
        ] : [shape("M27 27H33V28H31V29H28V28H27Z", "#774a3e")]),
      ]),
      ...(named && hair === 1 ? [
        shape("M8 19V12H10V9H13V6H17V4H22V2H28V1H33V3H37V5H40V4H42V8H44V10H47V8H48V14H46V17H43V20H40V23H37V20H34V17H31V14H27V12H20V14H16V16H13V21H10V19Z", hairTone[hair]),
        shape("M10 13H12V10H15V8H20V7H24V5H29V4H33V5H29V7H26V8H22V9H17V11H14V13H12V16H10Z", "#404155"),
        shape("M19 11H22V9H28V7H32V6H36V8H40V7H42V9H39V10H34V9H30V10H26V11H23V13H20V14H18V13H19Z", "#505165"),
        shape("M28 11H32V12H35V14H42V12H45V11H47V14H45V16H41V17H37V16H34V14H31V13H27V12H28Z", "#38394d"),
      ] : [
      shape(alignCrown(hairline[hair], hair), hairTone[hair]),
      shape("M15 11H18V8H22V7H31V8H34V10H31V9H23V10H19V12H16V15H14V13H15Z", "#575365"),
      ...(hair === 1 ? [
        shape("M19 6H22V4H32V5H27V6H24V8H20Z", "#3d3e50"),
        shape("M32 6H36V8H38V11H39V15H37V12H35V10H33V8H32Z", "#3b3b50"),
        shape("M23 7H29V8H25V9H21V8H23Z", "#827484"),
      ] : []),
      ]),
    ]],
  ].map(([part, shapes]) => [part, shapes.map((entry) => tailoredPixel(entry, part))]);
}
