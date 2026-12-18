import { useEffect, useRef, useState } from "react";
import KnightAvatar from "./KnightAvatar";

export { defaultWardrobe as playestevLook } from "./wardrobe.mjs";
export function IslandWalker({ look, x, y, local, talking, faceFront = false, yaw }) {
  const prev = useRef([x, y]);
  const duration = local ? 310 : 540;
  const [pose, setPose] = useState({ direction: "se", walking: false });

  useEffect(() => {
    // Use map coordinates, not layout pixels, so zoom does not trigger a walk.
    const dx = x - prev.current[0], dy = y - prev.current[1];
    prev.current = [x, y];
    if (!dx && !dy) return;
    const screenX = 31 * dx - 29 * dy;
    const screenY = 13 * dx + 15 * dy;
    const direction = (screenY < 0 ? "n" : "s") + (screenX < 0 ? "w" : "e");
    const frame = requestAnimationFrame(() => setPose({ direction, walking: true }));
    const stop = setTimeout(() => setPose({ direction, walking: false }), duration);
    return () => { cancelAnimationFrame(frame); clearTimeout(stop); };
  }, [x, y, duration]);

  return <Character look={look} direction={faceFront ? "se" : pose.direction} yaw={yaw} walking={pose.walking} talking={talking} />;
}

export default function Character({look,direction="se",walking=false,talking=false,yaw}){
  const back=direction.startsWith("n"), west=direction.endsWith("w");
  return <KnightAvatar look={look} yaw={yaw??(back?(west?-2.8:2.8):(west?-.20:.20))} walking={walking} talking={talking}/>;
}
