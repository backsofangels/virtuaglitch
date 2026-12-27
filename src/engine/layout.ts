import type { Word } from './scene';

export const SPLITS = ['letters', 'words', 'lines'] as const;
export const PRESETS = ['fade', 'up', 'down', 'left', 'right', 'drop', 'zoom', 'spin', 'flip', 'blur', 'wipe', 'scramble'] as const;
export type Preset = (typeof PRESETS)[number];

export const EASES = {
  out: (t: number) => 1 - (1 - t) ** 3,
  linear: (t: number) => t,
  back: (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, // overshoots, then settles
  elastic: (t: number) => (t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * (Math.PI / 1.5)) + 1),
  bounce: (t: number) => {
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t - 1.5 / d) ** 2 + 0.75;
    if (t < 2.5 / d) return n * (t - 2.25 / d) ** 2 + 0.9375;
    return n * (t - 2.625 / d) ** 2 + 0.984375;
  },
};
export type Ease = keyof typeof EASES;

export interface Piece {
  text: string;
  dx: number; // centre, in virtual pixels from the word's centre
  dy: number;
  alpha: number;
  scale: number;
  rot: number; // turns
  color?: string; // only when different from the word's
  weight?: number;
  sy?: number; // vertical squash, for flip
  blur?: number; // pixels
  reveal?: [number, number]; // visible share of the width, from and to
}

const LINE_HEIGHT = 1.15;
// shortcut: fixed entry/exit time, add a control when a show needs another speed
const DURATION = 0.125; // cycles

const clamp = (v: number) => Math.min(1, Math.max(0, v));
// screen size in virtual pixels, as drawn by the renderer
const SCREEN = { w: 1920, h: 1080 };

const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&?';
// same instant, same characters: no Math.random
const scramble = (text: string, v: number, seed: number) =>
  [...text]
    .map((letter, i) => {
      const noise = Math.abs(Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453) % 1;
      return letter.trim() && (i + 0.5) / text.length > v ? GLYPHS[Math.floor(noise * GLYPHS.length)] : letter;
    })
    .join('');

// v: 0 = gone, 1 = in place. side: 1 while entering, -1 while leaving (keeps moving the same way)
function animate(piece: Piece, preset: Preset, v: number, side: number, fsize: number, seed: number) {
  const away = (1 - v) * side;
  // these two uncover the text instead of fading it
  if (preset === 'wipe') {
    if (v < 1) piece.reveal = side > 0 ? [0, clamp(v)] : [1 - clamp(v), 1];
    return;
  }
  if (preset === 'scramble') {
    if (v <= 0) piece.alpha = 0;
    else if (v < 1) piece.text = scramble(piece.text, v, seed);
    return;
  }
  piece.alpha *= clamp(v); // back and elastic go past 1
  if (preset === 'left') piece.dx += away * fsize * 1.5;
  if (preset === 'right') piece.dx -= away * fsize * 1.5;
  if (preset === 'drop') piece.dy -= away * fsize * 4;
  if (preset === 'flip') piece.sy = (piece.sy ?? 1) * Math.max(0, v);
  if (preset === 'blur') piece.blur = Math.max(piece.blur ?? 0, (1 - clamp(v)) * fsize * 0.2); // the exit must not undo the entrance
  if (preset === 'up') piece.dy += away * fsize;
  if (preset === 'down') piece.dy -= away * fsize;
  if (preset === 'zoom') piece.scale *= Math.max(0, v);
  if (preset === 'spin') piece.rot -= away * 0.25;
}

/** Splits a word into the pieces to draw. `measure` returns the width of a string in the word's font. */
export function layout(word: Word, measure: (text: string) => number, screen = SCREEN): Piece[] {
  const lines = word.text.normalize('NFC').split('\n');
  // block: every line gets the size that makes it as wide as asked, then all shrink if too tall
  let sizes = lines.map((line) => {
    const width = measure(line);
    return word.block && width ? (word.block * screen.w) / width : 1;
  });
  const tall = sizes.reduce((sum, k) => sum + k * word.fsize * LINE_HEIGHT, 0);
  if (word.block && tall > 0.9 * screen.h) sizes = sizes.map((k) => (k * 0.9 * screen.h) / tall);
  const height = sizes.reduce((sum, k) => sum + k * word.fsize * LINE_HEIGHT, 0);

  // on a circle every letter needs its own place, even if they move together
  const split = word.circle ? 'letters' : word.split;
  const found: { text: string; dx: number; dy: number; scale: number }[] = [];
  let top = -height / 2;
  lines.forEach((line, row) => {
    const scale = sizes[row];
    const dy = top + (scale * word.fsize * LINE_HEIGHT) / 2;
    top += scale * word.fsize * LINE_HEIGHT;
    const width = measure(line);
    // position from the text before the piece, so that spacing matches the unsplit line
    const add = (text: string, start: number) =>
      found.push({ text, dx: (measure(line.slice(0, start) + text) - measure(text) / 2 - width / 2) * scale, dy, scale });
    if (split === 'words') for (const m of line.matchAll(/\S+/g)) add(m[0], m.index);
    else if (split === 'letters') {
      let start = 0;
      for (const letter of line) {
        if (letter.trim()) add(letter, start);
        start += letter.length;
      }
    } else add(line, 0);
  });

  const count = word.split ? found.length : 1;
  const duration = word.anim ? Math.min(word.anim, word.duration / 2) : Math.min(DURATION, word.duration / 4);
  const ease = EASES[word.ease ?? 'out'];
  // never so slow that the last pieces miss the event
  const stagger = Math.min(word.stagger, word.duration / 2 / Math.max(count - 1, 1));

  return found.map((f, i) => {
    const piece: Piece = { ...f, alpha: 1, rot: 0 };
    const fsize = word.fsize * f.scale;
    const order = word.split ? i : 0;
    if (word.enter) {
      animate(piece, word.enter, ease(clamp((word.age - order * stagger) / duration)), 1, fsize, i + Math.floor(word.age * 32) * 97);
    }
    const each = (name: Parameters<NonNullable<Word['each']>>[0]) => word.each?.(name, i / found.length);
    const number = (value: unknown, fallback: number) => (Number.isFinite(Number(value)) ? Number(value) : fallback);
    const color = each('eachColor');
    if (typeof color === 'string') piece.color = color;
    const weight = each('eachWeight');
    if (weight !== undefined) piece.weight = Math.min(900, Math.max(100, number(weight, word.weight)));
    piece.rot += number(each('eachRot') ?? 0, 0);
    piece.scale *= Math.min(5, Math.max(0, number(each('eachScale') ?? 1, 1)));
    piece.dy += number(each('eachY') ?? 0, 0) * fsize;
    if (word.exit) {
      const left = word.duration - word.age - (count - 1 - order) * stagger;
      animate(piece, word.exit, ease(clamp(left / duration)), -1, fsize, i + Math.floor(word.age * 32) * 97);
    }
    if (word.circle) {
      // the straight line is bent around the centre: distance along it becomes angle
      const angle = piece.dx / word.circle;
      const radius = word.circle - piece.dy;
      piece.dx = radius * Math.sin(angle);
      piece.dy = -radius * Math.cos(angle);
      piece.rot += angle / (2 * Math.PI);
    }
    return piece;
  });
}
