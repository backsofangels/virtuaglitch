import { expect, it } from 'vitest';
import { EASES, layout, type Ease } from '../src/engine/layout';
import type { Word } from '../src/engine/scene';

const measure = (text: string) => text.length * 10;
const word = (over: Partial<Word>): Word => ({
  text: 'ab cd', fsize: 100, weight: 700, font: 'inter', x: 0.5, y: 0.5, glitch: 0, rot: 0, kaleid: 0, trail: 0,
  color: '#fff', stagger: 0, age: 0.5, duration: 1, block: 0, ...over,
});
const texts = (over: Partial<Word>) => layout(word(over), measure).map((p) => p.text);

it('splits into lines, words and letters', () => {
  expect(texts({ text: 'ab cd\nè' })).toEqual(['ab cd', 'è']);
  expect(texts({ split: 'words', text: 'ab cd\nè' })).toEqual(['ab', 'cd', 'è']);
  expect(texts({ split: 'letters' })).toEqual(['a', 'b', 'c', 'd']);
});

it('keeps pieces where they are in the unsplit line, lines centred', () => {
  expect(layout(word({ split: 'words' }), measure).map((p) => p.dx)).toEqual([-15, 15]);
  expect(layout(word({ text: 'a\nb' }), measure).map((p) => Math.round(p.dy))).toEqual([-57, 57]);
});

it('staggers the entrance and ends in place', () => {
  const at = (age: number) => layout(word({ split: 'letters', enter: 'up', stagger: 0.1, age }), measure);
  const [first, , , last] = at(0.15);
  expect(first).toMatchObject({ alpha: 1, dy: 0 });
  expect(last.alpha).toBe(0);
  expect(last.dy).toBe(100); // still below
  expect(at(0.9).every((p) => p.alpha === 1 && p.dy === 0)).toBe(true);
});

it('every piece enters and leaves even with a huge stagger', () => {
  const over = { split: 'letters', enter: 'fade', exit: 'up', stagger: 9 } as const;
  expect(layout(word({ ...over, age: 0.99999 }), measure).every((p) => p.alpha < 0.01 && p.dy < 0)).toBe(true);
  expect(layout(word({ ...over, age: 0 }), measure).every((p) => p.alpha === 0)).toBe(true);
});

it('block gives every line the same width and keeps it on screen', () => {
  const [a, b] = layout(word({ text: 'aa\naaaa', block: 0.5, fsize: 10 }), measure);
  expect([a.scale * 20, b.scale * 40]).toEqual([960, 960]);
  const tall = layout(word({ text: 'a\na\na', block: 1 }), measure);
  expect(tall.reduce((sum, p) => sum + p.scale * 100 * 1.15, 0)).toBeCloseTo(972);
});

it('every easing starts hidden and ends in place', () => {
  for (const ease of Object.keys(EASES) as Ease[]) {
    const at = (age: number) => layout(word({ enter: 'up', ease, age }), measure)[0];
    expect(at(0).alpha).toBeCloseTo(0);
    expect(at(0.9).dy).toBeCloseTo(0);
  }
});

it('wipe uncovers from the left and leaves towards the right', () => {
  const at = (age: number) => layout(word({ enter: 'wipe', exit: 'wipe', ease: 'linear', age }), measure)[0];
  expect(at(0).reveal).toEqual([0, 0]);
  expect(at(0.0625).reveal).toEqual([0, 0.5]);
  expect(at(0.5).reveal).toBeUndefined();
  expect(at(0.9375).reveal).toEqual([0.5, 1]);
});

it('scramble gives the same characters at the same instant and ends on the text', () => {
  const at = (age: number) => layout(word({ text: 'ab cd', enter: 'scramble', ease: 'linear', age }), measure)[0].text;
  expect(at(0.01)).toBe(at(0.01));
  expect(at(0.01)).not.toBe('ab cd');
  expect(at(0.01)[2]).toBe(' ');
  expect(at(0.5)).toBe('ab cd');
});

it('circle puts every letter at the radius', () => {
  const pieces = layout(word({ text: 'abcd', circle: 100 }), measure);
  expect(pieces).toHaveLength(4);
  for (const p of pieces) expect(Math.hypot(p.dx, p.dy)).toBeCloseTo(100);
  expect(pieces[0].rot).toBeCloseTo(-pieces[3].rot);
});

it('new entrances start away and end in place', () => {
  const at = (enter: Word['enter'], age: number) => layout(word({ enter, ease: 'linear', age }), measure)[0];
  expect(at('left', 0).dx).toBe(150);
  expect(at('right', 0).dx).toBe(-150);
  expect(at('drop', 0).dy).toBe(-400);
  expect(at('blur', 0).blur).toBe(20);
  expect(at('flip', 0).sy).toBe(0);
  expect(at('left', 0.5)).toMatchObject({ dx: 0, alpha: 1 });
});

it('blur entrance survives a blur exit, and drop leaves downwards', () => {
  const at = (over: Partial<Word>) => layout(word({ ease: 'linear', ...over }), measure)[0];
  expect(at({ enter: 'blur', exit: 'blur', age: 0 }).blur).toBe(20);
  expect(at({ exit: 'drop', age: 0.99999 }).dy).toBeGreaterThan(300);
});

it('the opacity never goes back while the movement bounces', () => {
  for (const ease of Object.keys(EASES) as Ease[]) {
    const alphas = Array.from({ length: 50 }, (_, i) => layout(word({ enter: 'up', ease, anim: 0.5, age: i / 100 }), measure)[0].alpha);
    alphas.forEach((alpha, i) => expect(alpha).toBeGreaterThanOrEqual(alphas[i - 1] ?? 0));
  }
});

it('the word is whole between a long entrance and a long exit', () => {
  const over = { split: 'letters', enter: 'up', exit: 'up', anim: 0.5, stagger: 0.2 } as const;
  for (const piece of layout(word({ ...over, age: 0.5 }), measure)) {
    expect(piece.alpha).toBeCloseTo(1);
    expect(piece.dy).toBeCloseTo(0);
  }
});

it('scramble keeps the left edge still', () => {
  const uneven = (text: string) => [...text].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  for (const age of [0.01, 0.05, 0.1, 0.5]) {
    const [piece] = layout(word({ text: 'WIMMIWI', enter: 'scramble', ease: 'linear', age }), uneven);
    expect(piece.dx - uneven(piece.text) / 2).toBeCloseTo(-uneven('WIMMIWI') / 2);
  }
});

it('with overlap the old word keeps its distance from the new one', () => {
  for (const age of [0.02, 0.1, 0.2]) {
    const over = { enter: 'rise', exit: 'rise', ease: 'expo', anim: 0.3, overlap: 1 } as const;
    const [fresh] = layout(word({ ...over, age }), measure);
    const [old] = layout(word({ ...over, age: 1 + age }), measure);
    expect(fresh.mask! - old.mask!).toBeCloseTo(1);
  }
});
