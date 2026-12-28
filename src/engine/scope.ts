import * as core from '@strudel/core';
import * as mini from '@strudel/mini';
import { NUMBERS, STRINGS } from './effects';
import { FONTS } from './fonts';
import { EASES, LOOK_BACK, PRESETS, SPLITS } from './layout';

const { Pattern, Hap, reify, registerControl, evalScope } = core;

export const VISUAL_PROPS = ['fsize', 'weight', 'x', 'y', 'glitch', 'rot', 'kaleid', 'trail', 'split', 'enter', 'exit', 'stagger', 'block', 'ease', 'anim', 'font', ...(Object.keys(NUMBERS) as (keyof typeof NUMBERS)[]), ...STRINGS] as const;
// Spread over the pieces of a split text: see layout.ts
export const EACH_PROPS = ['eachColor', 'eachWeight', 'eachRot', 'eachScale', 'eachY'] as const;
// Names we add to Strudel; a test fails if a Strudel update takes one of them.
export const OWN_NAMES = ['text', ...VISUAL_PROPS.filter((p) => p !== 'x' && p !== 'y'), ...EACH_PROPS, 'line', 'setbpm'] as const;

// a typo must show up as an error, not as a missing animation
const CHOICES: Record<string, readonly string[]> = { split: SPLITS, enter: PRESETS, exit: PRESETS, ease: Object.keys(EASES), font: Object.keys(FONTS) };
const check = (name: string, value: unknown) => {
  if (CHOICES[name] && !CHOICES[name].includes(value as string))
    throw new Error(`${name}: "${value}" does not exist, use ${CHOICES[name].join(', ')}`);
  return value;
};

// Unlike Strudel's controls, the value is read at the queried instant (hap.part),
// not once at the event onset: so .weight(sine) moves while the word is on screen.
function registerLive(name: string) {
  const { [name]: create } = registerControl(name);
  Pattern.prototype[name] = function (this: any, value: unknown) {
    const left = this;
    const right = reify(value);
    return new Pattern((state: any) =>
      left.query(state).flatMap((hap: any) =>
        right.query(state.setSpan(hap.part)).flatMap((other: any) => {
          const part = hap.part.intersection(other.part);
          if (!part) return [];
          const value = { ...hap.value, [name]: check(name, other.value) };
          // a shake is a hit that dies out, so its start counts too
          if (name === 'shake') value.shakeFrom = other.whole && Number(other.whole.begin);
          return [new Hap(hap.whole, part, value, other.combineContext(hap))];
        }),
      ),
    );
  };
  return create;
}

// the pattern itself travels with the word: it can only be read once the pieces are known
function registerEach(name: string) {
  Pattern.prototype[name] = function (this: any, value: unknown) {
    const pattern = reify(value);
    return this.withValue((v: any) => ({ ...v, [name]: pattern }));
  };
}

/** The song typed beside the editor, and where we are in it. */
export const song = {
  lines: [''],
  index: 0,
  since: 0,
  last: undefined as { line: string; since: number; until: number } | undefined, // the line before, while it leaves
};

// the current line of the song: one event per cycle, but `since` keeps the time of the last change
export const line = new Pattern((state: any) =>
  state.span.spanCycles.flatMap((part: any) =>
    [
      ...(song.last && Number(part.begin) < song.last.until + LOOK_BACK ? [song.last] : []),
      { line: song.lines[song.index] ?? '', since: song.since },
    ].map((value) => new Hap(part.begin.wholeCycle(), part, value)),
  ),
);

export const text = (words: unknown) =>
  reify(words).withHap((hap: any) =>
    hap.withValue((value: any) => {
      // from `line`: " / " breaks the line, everything else is taken as typed
      if (value?.line !== undefined) return { text: value.line.replaceAll(' / ', '\n'), since: value.since, until: value.until };
      // only mini-notation leaves carry a location: '...' literals keep their underscores
      const word = hap.context.locations?.length ? String(value).replaceAll('_', ' ') : String(value);
      return { text: word.replaceAll('ʼ', '’') };
    }),
  );

let ready: Promise<unknown> | undefined;
export const loadScope = () =>
  (ready ??= (EACH_PROPS.forEach(registerEach), evalScope)(core, mini, {
    text,
    line,
    ...Object.fromEntries(VISUAL_PROPS.map((name) => [name, registerLive(name)])),
  }));
