import { IslandWalker } from "./Character";
import { SIZE, PROPS, key } from "./island.mjs";
import styles from "./island.module.css";

const W = 900;
const H = 542;
const point = (x, y) => [385 + 31 * x - 29 * y, 196 + 13 * x + 15 * y];
const polygon = (points) => points.map((p) => p.join(",")).join(" ");
const cells = Array.from({ length: SIZE[0] * SIZE[1] }, (_, i) => [i % SIZE[0], Math.floor(i / SIZE[0])]);
const arrows = { ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0] };
const floor = ["#aa583c", "#b86344", "#bd6949", "#a95438", "#b35d42"];
const flags = ["#459455", "#f0ddae", "#c84042", "#f0ddae"];
const lights = ["#ffd67c", "#ff9f66", "#fff2ac"];

function Gift({ x, y, color = "#b93542", scale = 1 }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <ellipse cy="3" rx="15" ry="4" fill="#4c2720" opacity=".5" />
    <path d="M-13-16 5-19 14-15 14-3-4 2-13-3Z" fill={color} stroke="#47261e" strokeWidth="2" />
    <path d="M-13-16-4-12 14-15M-4-12V2M-8-18 2-14V0M-13-9-4-5 14-8" fill="none" stroke="#f7c95c" strokeWidth="2" />
    <path d="M0-15Q-13-26-8-26T0-15Q11-28 13-23T0-15" fill="none" stroke="#ffd985" strokeWidth="2" />
  </g>;
}

function Tree({ x, y }) {
  return <g transform={`translate(${x} ${y})`}>
    <ellipse cy="1" rx="53" ry="12" fill="#39261c" opacity=".55" />
    <path d="M-9-28H10V3H-9Z" fill="#643d25" />
    {[0,1,2,3,4].map((i) => <path key={i} transform={`translate(0 ${-i*17}) scale(${1-i*.135} 1)`}
      d="M0-68 9-52 21-43 18-38 32-29 29-24 43-17 41-11 21-7 14-10 0-4-12-10-24-7-44-13-43-18-29-25-32-30-18-40-21-44-9-54Z"
      fill={i%2 ? "#2d613d" : "#204a36"} stroke="#162c24" strokeWidth="3" />)}
    <path d="M0-154 4-144 15-144 7-137 10-127 0-133-10-127-7-137-15-144-4-144Z" fill="#ffe391" stroke="#a65926" strokeWidth="2" />
    {[[-4,-113],[14,-92],[-14,-85],[24,-66],[-26,-60],[2,-71],[4,-38],[-35,-32],[32,-34],[-14,-29],[17,-17],[-26,-16]].map(([a,b], i) =>
      <circle key={i} cx={a} cy={b} r={i%3===0 ? 4 : 3} fill={["#ffde75","#ed674d","#a5e790"][i%3]} stroke="#ffe2a4" strokeWidth="1" />)}
    <Gift x={-29} y={6} /><Gift x={-5} y={10} color="#348959" /><Gift x={21} y={5} color="#a66a38" />
  </g>;
}

function Stage({ x, y }) {
  return <g transform={`translate(${x} ${y})`}>
    <path d="M-75-12-43-33 67-21 77-7 43 10-75 1Z" fill="#512b21" />
    <path d="M-75-22-42-39 64-30 77-17 43 1-75-12Z" fill="#cf8a4c" stroke="#643628" strokeWidth="3" />
    <path d="M-66-21V-105H65V-22Z" fill="#642d2d" stroke="#46251f" strokeWidth="5" />
    <path d="M-66-105H65V-94Q29-75 53-24H35Q17-65 34-94H-33Q-17-62-38-24H-58Q-32-72-66-94Z" fill="#9f3b3d" />
    <path d="M-32-90H32V-58H-32Z" fill="#f3d494" stroke="#a26b41" strokeWidth="2" />
    <text x="0" y="-68" textAnchor="middle" fontSize="15" fontWeight="900" fontFamily="monospace" fill="#572d28">POSADA</text>
    <path d="M25-52V-27M16-25H33M22-54 30-50" stroke="#342725" strokeWidth="4" />
    {Array.from({ length: 9 }, (_, i) => <rect key={i} x={-61+i*12} y={-13+i*.9} width="4" height="4" fill={lights[i%3]} />)}
  </g>;
}

function Pinata() {
  return <g transform="translate(440 132)">
    <path d="M0-98V-28" stroke="#f1c777" strokeWidth="2" />
    <path d="M0-42 12-15 41-24 27 2 41 23 12 18 0 43-11 18-40 25-27 2-41-23-12-15Z" fill="#cf4554" stroke="#f6c76a" strokeWidth="3" />
    <path d="M0-38 10-13-10-13ZM38-21 24 0 18-14ZM38 21 15 16 22 7ZM0 40-8 17H9ZM-37 21-20 7-15 16ZM-37-21-16-15-24 0Z" fill="#42abac" />
    <path d="M-17-10H16L21 2 12 14H-12L-21 2Z" fill="#e98239" stroke="#fce180" strokeWidth="2" />
    <path d="M0-7 7 1 0 9-7 1Z" fill="#fbdc74" />
    <path d="M-39-21v15m79-16v16m0 28v14m-79-14v13M0 40v16" stroke="#ffd275" strokeWidth="3" />
  </g>;
}

function Decor({ cell }) {
  const [x,y] = point(cell[0]+.5, cell[1]+.5);
  const icon = PROPS[key(cell)];
  if (icon === "🎄") return <Tree x={x} y={y} />;
  if (icon === "🎵") return <g transform={`translate(${x} ${y})`}><path d="M-15-38H14V0H-15Z" fill="#413138" stroke="#201c20" strokeWidth="3" /><circle cy="-25" r="6" fill="#736167"/><circle cy="-10" r="8" fill="#9a7874"/></g>;
  if (icon === "🎁") return <Gift x={x} y={y} color={(cell[0]+cell[1])%2 ? "#a73746" : "#408551"} />;
  if (icon === "🌲") return <g transform={`translate(${x} ${y})`}>
    <path d="M-13-11H13L10 2H-10Z" fill="#ad6a3b" stroke="#643929" strokeWidth="2" />
    <path d="M0-9-20-20-15-27-4-23-8-37 0-42 7-28 15-35 20-26 12-17Z" fill="#427047" stroke="#274731" strokeWidth="2" />
    <path d="M0-24 4-33 8-25 15-25 10-20 13-15 4-18-1-13-2-20-9-23Z" fill="#c74644" /><circle cx="4" cy="-23" r="2" fill="#ffd97b" />
  </g>;
  if (icon === "🔥") return <g transform={`translate(${x} ${y})`}><ellipse rx="20" ry="8" fill="#553129"/><path d="M-10-4-14-13-6-25-3-17 3-34 12-18 14-8 7-2Z" fill="#e9743f" stroke="#a44730" strokeWidth="2"/><path d="M-3-5-6-12 2-23 8-8 3-3Z" fill="#ffe092"/></g>;
  return <g transform={`translate(${x} ${y})`}><ellipse rx="16" ry="5" fill="#603c32"/><circle cy="-11" r="12" fill="#f4ded1"/><circle cy="-28" r="8" fill="#fff0dc"/><path d="M-8-30V-39H7V-30H11V-27H-11V-30Z" fill="#385040"/><path d="M-8-21 8-20V-16H2V-9H-2V-17H-8Z" fill="#bd4c45"/><path d="M0-28 8-25 0-24Z" fill="#df873e"/></g>;
}

export default function PosadaRoom({ players, myId, position, clock, move, cursor, localTalking }) {
  const scene = [
    ...cells.filter((cell) => PROPS[key(cell)]).map((cell) => ({ cell, id: key(cell) })),
    ...players.map((player) => ({ player, cell: player.user_id === myId ? position : [player.x, player.y], id: player.user_id })),
  ].sort((a,b) => point(...a.cell)[1] - point(...b.cell)[1]);
  const step = (direction) => move(cursor().map((value, i) => value + direction[i]));
  return <>
  <div className={styles.posadaMap} tabIndex={0} role="region" aria-label="Sala isométrica de Ganker Island" aria-describedby="island-controls" onKeyDown={(event) => {
    const direction = arrows[event.key];
    if (!direction) return;
    event.preventDefault();
    step(direction);
  }}>
    <svg viewBox={`0 0 ${W} ${H}`} className={styles.roomArt} aria-hidden="true">
      <defs>
        <radialGradient id="island-room-glow"><stop stopColor="#6d3f31"/><stop offset="1" stopColor="#10261f"/></radialGradient>
        <pattern id="island-room-bricks" width="32" height="15" patternUnits="userSpaceOnUse"><path d="M0 0H32M16 0V7M0 8H32M4 8V15" stroke="#7f4b35" opacity=".27" fill="none"/></pattern>
      </defs>
      <rect width={W} height={H} fill="url(#island-room-glow)" />
      <path d="M385 196 124 331V191L385 54 819 236V378Z" fill="#ae7753" stroke="#442c25" strokeWidth="7" />
      <path d="M385 196 124 331V191L385 54 819 236V378Z" fill="url(#island-room-bricks)" />
      <path d="M385 54V196M124 191 385 54 819 236M124 315 385 183 819 365" fill="none" stroke="#56382b" strokeWidth="9"/>
      <path d="M256 252V186Q258 152 279 145Q305 141 308 165V226ZM640 302V218Q640 184 669 193Q697 203 698 240V325Z" fill="#21342f" stroke="#774331" strokeWidth="10"/>
      <path d="M281 151V238M261 191 304 168M669 203V314M646 234 693 252" fill="none" stroke="#c48957" strokeWidth="4"/>
      <path d="M126 178Q330 76 498 110T821 220" fill="none" stroke="#e5bc81" strokeWidth="2"/>
      {Array.from({ length: 25 }, (_, i) => {
        const x = 134+i*28, y = 108 + (x-405)**2*.00069 + (x-405)*.066;
        return <g key={i} transform={`translate(${x} ${y})`}>
          <circle cy="-2" r="3" fill={lights[i%3]} />
          {i%2===0 && <><path d="M-10 0H11V17L7 20 2 17-3 20-10 17Z" fill={flags[(i/2)%4]} /><path d="M-5 6H6M-3 10H3M0 4V14" stroke="#342b2b" strokeWidth="1.3" /></>}
        </g>;
      })}
      <path d={`M${point(0,0)}L${point(14,0)}L${point(14,9)}L${point(0,9)}Z`} fill="#864531" stroke="#3f2b23" strokeWidth="11"/>
      {cells.map(([x,y]) => <polygon key={key([x,y])} className={styles.posadaTile} onClick={() => move([x,y])}
        points={polygon([point(x,y),point(x+1,y),point(x+1,y+1),point(x,y+1)])}
        fill={floor[(x*7+y*3+x*y)%floor.length]} stroke="#dc9871" strokeWidth="1"/>)}
      <g pointerEvents="none">
        <Stage x={106} y={290} />
        <Pinata />
      </g>
    </svg>
    <div className={styles.sceneLayer}>
      {scene.map(({ cell, player, id }) => {
        const [x,y] = point(cell[0]+.5,cell[1]+.5);
        if (!player) return <svg key={id} className={styles.decoLayer} viewBox={`0 0 ${W} ${H}`} aria-hidden="true"><Decor cell={cell} /></svg>;
        return <div key={id} className={styles.roomPlayer} style={{ left: x/W*100+"%", top: y/H*100+"%" }} data-self={player.user_id === myId}>
          {player.message && clock - Date.parse(player.message_at) < 6000 && <span className={styles.bubble}>{player.message}</span>}
          <span className={styles.sprite}><IslandWalker look={player.look} x={cell[0]} y={cell[1]} local={player.user_id === myId} talking={(player.user_id === myId && localTalking) || (Boolean(player.message) && clock - Date.parse(player.message_at) < 3500)} /></span>
          <span className={styles.name}>{player.nickname}</span>
        </div>;
      })}
    </div>
  </div>
  <div className={styles.touchPad} aria-label="Controles de movimiento">
    <button type="button" onClick={() => step(arrows.ArrowLeft)} aria-label="Mover al noroeste">↖</button>
    <button type="button" onClick={() => step(arrows.ArrowUp)} aria-label="Mover al noreste">↗</button>
    <button type="button" onClick={() => step(arrows.ArrowDown)} aria-label="Mover al suroeste">↙</button>
    <button type="button" onClick={() => step(arrows.ArrowRight)} aria-label="Mover al sureste">↘</button>
  </div>
  </>;
}
