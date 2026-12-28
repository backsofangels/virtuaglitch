import type { Moment } from '../engine/scene';

export interface Camera {
  x: number; // pixels
  y: number;
  rot: number; // radians
  zoom: number;
}

/** Where the camera is: the strongest shake and zoom among the words win. */
export function cameraAt({ words, cycle }: Moment): Camera {
  let level = 0;
  let age = 0;
  let zoom = 1;
  let drift = 0;
  for (const word of words) {
    if (Math.abs((word.camzoom ?? 1) - 1) > Math.abs(zoom - 1)) zoom = word.camzoom!;
    drift = Math.max(drift, word.drift ?? 0);
    // a hit: full at once, then it dies out. A continuous pattern has no start and is followed as it is
    const strength = (word.shake ?? 0) * (word.shakeAge === undefined ? 1 : 0.08 + 0.92 * Math.exp(-7 * word.shakeAge));
    if (strength > level) [level, age] = [strength, word.shakeAge ?? cycle];
  }
  let [x, y, rot] = [0, 0, 0];
  if (level) {
    const turn = 2 * Math.PI * age;
    // every hit pushes another way: same instant, same picture
    const way = Math.sin(Math.round((cycle - age) * 960) * 12.9898) * 43758.5453 * 2 * Math.PI;
    x = level * (42 * Math.cos(way) * Math.cos(turn * 19) + 16 * Math.sin(turn * 31 + way));
    y = level * (42 * Math.sin(way) * Math.cos(turn * 17) + 16 * Math.sin(turn * 27 + 2 * way));
    rot = level * 0.02 * Math.cos(turn * 13 + way);
    zoom *= 1 + level * 0.07; // closer, which also keeps the edges of a backdrop out of sight
  }
  if (drift) {
    // slow waves that never line up, slightly closer for the same reason
    const wave = (speed: number, phase: number) => Math.sin(cycle * speed + phase) + 0.5 * Math.sin(cycle * speed * 2.3 + phase * 2);
    x += zoom * wave(1.1, 0) * drift * 20;
    y += zoom * wave(1.4, 2) * drift * 14;
    rot += wave(0.8, 4) * drift * 0.009;
    zoom *= 1 + drift * 0.08;
  }
  return { x, y, rot, zoom };
}
