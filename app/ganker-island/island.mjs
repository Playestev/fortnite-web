export const SIZE = [14, 9];
export const START = [6, 7];
export const PROPS = {
  "1,1": "🌲", "2,1": "🌲", "11,1": "🌲", "12,1": "🌲",
  "6,2": "🎄", "5,2": "🎁", "7,2": "🎁", "6,3": "🎁",
  "1,6": "☃️", "12,6": "☃️", "11,4": "🎵", "2,4": "🔥",
};
export const key = ([x, y]) => x + "," + y;
export const walkable = (p) => p.every(Number.isInteger) &&
  p[0] >= 0 && p[1] >= 0 && p[0] < SIZE[0] && p[1] < SIZE[1] && !PROPS[key(p)];

export function route(start, end) {
  if (!walkable(start) || !walkable(end)) return [];
  const queue = [[start, []]];
  const seen = new Set([key(start)]);
  for (let i = 0; i < queue.length; i++) {
    const [[x, y], path] = queue[i];
    if (key([x, y]) === key(end)) return path;
    for (const next of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]) {
      if (!walkable(next) || seen.has(key(next))) continue;
      seen.add(key(next));
      queue.push([next, [...path, next]]);
    }
  }
  return [];
}
