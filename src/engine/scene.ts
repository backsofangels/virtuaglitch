import { NUMBERS, STRINGS, type Effects, type NumberEffect } from './effects';
import type { FontName } from './fonts';
import { LOOK_BACK, type Ease, type Preset, type SPLITS } from './layout';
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
  shakeAge?: number; // cycles since the last hit of the shake, absent for a continuous pattern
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

export interface Moment {
  cycle: number;
  words: Word[];
}

/** The words of `now` as they were at `share` (0..1) of the way back to `then`, without asking the pattern again. */
export function between(now: Moment, then: Moment, share: number): Moment {
  const back = (now.cycle - then.cycle) * share;
  const words = now.words.map((word) => {
    const age = Math.max(0, word.age - back); // a word just born is not mixed with nothing: cuts stay sharp
    const old = then.words.find((o) => o.text === word.text && Math.abs(now.cycle - word.age - (then.cycle - o.age)) < 1e-6);
    const moved: any = { ...word, age };
    if (word.shakeAge !== undefined) moved.shakeAge = Math.max(0, word.shakeAge - back);
    if (old)
      for (const [key, value] of Object.entries(word)) {
        const from = (old as any)[key];
        if (key === 'age' || key === 'shakeAge' || key === 'duration' || typeof value !== 'number' || typeof from !== 'number') continue;
        // a jump, such as a saw starting again, is not a movement
        if ((key === 'x' || key === 'y' || key === 'rot') && Math.abs(value - from) > 0.25) continue;
        moved[key] = value + (from - value) * share;
      }
    return moved as Word;
  });
  return { cycle: now.cycle - back, words };
}

const query = (pattern: any, from: number, to: number): any[] =>
  pattern.queryArc(from, to, { propagateExceptions: true }).filter((hap: any) => typeof hap.value?.text === 'string');

/** Words whose event is over and whose exit still plays, with the values of their last instant. */
function leavingAt(pattern: any, cycle: number) {
  const ends = query(pattern, Math.max(0, cycle - LOOK_BACK), cycle)
    .filter(({ value, whole }) => value.exit && value.overlap && value.since === undefined && whole && Number(whole.end) <= cycle)
    .map(({ whole }) => Number(whole.end));
  return [...new Set(ends)].flatMap((end) =>
    query(pattern, end - 1e-6, end).filter(({ value, whole }) => value.exit && value.overlap && whole && Number(whole.end) === end),
  );
}

/** What to draw at the given cycle position. Throws if the pattern throws. */
export function sceneAt(pattern: any, cycle: number): Word[] {
  const now = query(pattern, cycle, cycle + 1e-6);
  const isLast = ({ value }: any) => value.until !== undefined;
  const live = now.filter((hap) => !isLast(hap));
  // an old line of the song is over too, but stays in the pattern
  const lines = now.filter((hap) => isLast(hap) && hap.value.exit && cycle - hap.value.until < LOOK_BACK);
  const words = toWords(live, cycle);
  const leaving = toWords([...leavingAt(pattern, cycle), ...lines], cycle);
  const sheet = words.find((word) => word.knockout)?.knockout;
  // what changes the whole picture belongs to the new words, or it would cross the beat
  if (words.length)
    for (const word of leaving) {
      Object.assign(word, { glitch: 0, kaleid: 0, shake: 0, camzoom: 1, backdrop: undefined });
      if (word.knockout && sheet) word.knockout = sheet;
    }
  return [...leaving, ...words]; // the new words go on top
}

function toWords(haps: any[], cycle: number): Word[] {
  return haps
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
      ...(value.until !== undefined && { overlap: 1 }),
      // a line of the song stays until the next one, and leaves over it
      age: value.since !== undefined ? cycle - value.since : whole ? cycle - Number(whole.begin) : 0,
      duration: value.until !== undefined ? value.until - value.since : value.since !== undefined ? Infinity : whole ? Number(whole.end) - Number(whole.begin) : 1,
      shakeAge: value.shakeFrom === undefined ? undefined : cycle - Math.max(value.shakeFrom, value.since ?? (whole ? Number(whole.begin) : 0)),
      // later pieces look further ahead in time, so the values run along the text
      each: (name: EachProp, position: number) =>
        value[name]?.queryArc(cycle + position, cycle + position + 1e-6)[0]?.value,
    }));
}
