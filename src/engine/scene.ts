import { NUMBERS, STRINGS, type Effects, type NumberEffect } from './effects';
import type { FontName } from './fonts';
import type { Ease, Preset, SPLITS } from './layout';
import type { EACH_PROPS } from './scope';

type EachProp = (typeof EACH_PROPS)[number];

export interface Word extends Effects {
  text: string;
  fsize: number; // pixels on a 1080 high virtual screen
  weight: number; // 100..900
  font: FontName;
  x: number; // 0..1
  y: number; // 0..1
  glitch: number; // 0..1
  rot: number; // turns: 0.25 = 90 degrees clockwise
  kaleid: number; // mirrored slices, 0 = off
  trail: number; // 0..0.98, how much of the previous frame stays
  color: string; // CSS colour, from Strudel's own .color()
  split?: (typeof SPLITS)[number];
  enter?: Preset;
  exit?: Preset;
  stagger: number; // cycles between one piece and the next
  block: number; // 0..1: each line is stretched to this share of the screen width, 0 = off
  ease?: Ease;
  anim?: number; // length of entrance and exit, in cycles
  age: number; // cycles since the event started
  duration: number; // length of the event, in cycles
  // value of an each* pattern for the piece at the given position (0..1 along the text)
  each?: (name: EachProp, position: number) => unknown;
}

const num = (value: unknown, fallback: number, min = -Infinity, max = Infinity) => {
  const n = Number(value ?? fallback);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

// only what the code set: the renderer knows the neutral values
function effects(value: any): Effects {
  const found: Effects = {};
  for (const [name, [neutral, min, max]] of Object.entries(NUMBERS))
    if (value[name] !== undefined) found[name as NumberEffect] = num(value[name], neutral, min, max);
  for (const name of STRINGS) if (typeof value[name] === 'string') found[name] = value[name];
  return found;
}

/** What to draw at the given cycle position. Throws if the pattern throws. */
export function sceneAt(pattern: any, cycle: number): Word[] {
  return pattern
    .queryArc(cycle, cycle + 1e-6, { propagateExceptions: true })
    .filter((hap: any) => typeof hap.value?.text === 'string')
    .map(({ value, whole }: any) => ({
      ...effects(value),
      text: value.text,
      fsize: num(value.fsize, 200, 0, 2000),
      weight: num(value.weight, 700, 100, 900),
      font: value.font ?? 'inter',
      x: num(value.x, 0.5),
      y: num(value.y, 0.5),
      glitch: num(value.glitch, 0, 0, 1),
      rot: num(value.rot, 0),
      kaleid: Math.round(num(value.kaleid, 0, 0, 24)),
      trail: num(value.trail, 0, 0, 0.98),
      color: typeof value.color === 'string' ? value.color : '#fff',
      split: value.split,
      enter: value.enter,
      exit: value.exit,
      stagger: num(value.stagger, 0, 0),
      block: num(value.block, 0, 0, 1),
      ease: value.ease,
      anim: value.anim === undefined ? undefined : num(value.anim, 0.125, 0.01, 4),
      // a line of the song stays until the next one: it enters once and never exits by itself
      age: value.since !== undefined ? cycle - value.since : whole ? cycle - Number(whole.begin) : 0,
      duration: value.since !== undefined ? Infinity : whole ? Number(whole.end) - Number(whole.begin) : 1,
      // later pieces look further ahead in time, so the values run along the text
      each: (name: EachProp, position: number) =>
        value[name]?.queryArc(cycle + position, cycle + position + 1e-6)[0]?.value,
    }));
}
