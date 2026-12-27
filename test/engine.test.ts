import { beforeAll, describe, expect, it } from 'vitest';
import * as core from '@strudel/core';
import { transpiler } from '@strudel/transpiler';
import { loadScope, OWN_NAMES, song } from '../src/engine/scope';
import { sceneAt } from '../src/engine/scene';
import { layout } from '../src/engine/layout';
import { fixApostrophes } from '../src/engine/preprocess';
import { createEngine, SCHEDULE_LAG } from '../src/engine/engine';

const taken = OWN_NAMES.filter((name) => name in core || name in core.Pattern.prototype);

const scene = async (code: string, cycle: number) => {
  const { pattern } = await core.evaluate(fixApostrophes(code), transpiler);
  return sceneAt(pattern, cycle);
};
const words = async (code: string, cycle = 0) => (await scene(code, cycle)).map((w) => w.text);

beforeAll(loadScope);

it('does not overwrite any Strudel name', () => expect(taken).toEqual([]));

describe('example', () => {
  const code = `text("<NON DORMIRE>*2")
    .fsize("<200 320>")
    .weight(sine.range(100, 900).slow(2))
    .glitch("0 0 0 .8")`;

  it('alternates words and sizes', async () => {
    expect((await scene(code, 0.1))[0]).toMatchObject({ text: 'NON', fsize: 200, glitch: 0 });
    expect(await words(code, 0.6)).toEqual(['DORMIRE']);
    expect((await scene(code, 1.1))[0].fsize).toBe(320);
  });
  it('applies glitch only in the last quarter', async () => {
    expect((await scene(code, 0.8))[0].glitch).toBe(0.8);
  });
  it('moves a signal within one word', async () => {
    const [a] = await scene(code, 0.1);
    const [b] = await scene(code, 0.4);
    expect(b.weight).toBeGreaterThan(a.weight);
  });
});

describe('phrases', () => {
  it('underscore is a space in mini-notation only', async () => {
    expect(await words(`text("NON_DORMIRE")`)).toEqual(['NON DORMIRE']);
    expect(await words(`text('a_b')`)).toEqual(['a_b']);
  });
  it('keeps literals whole', async () => {
    expect(await words(`text('Non dormire, mai!')`)).toEqual(['Non dormire, mai!']);
    expect(await words(`text(cat('uno!', 'due?'))`, 1)).toEqual(['due?']);
  });
  it('accepts accents and apostrophes', async () => {
    expect(await words(`text("l'alba")`)).toEqual(['l’alba']);
    expect(await words(`text("perché")`)).toEqual(['perché']);
  });
  it('leaves apostrophes outside mini strings alone', () => {
    const code = `// l'alba "l'x"\ntext('a"b')`;
    expect(fixApostrophes(code)).toBe(code);
  });
});

it('keeps the previous version on error and applies bpm only on success', async () => {
  const engine = createEngine();
  expect(await engine.evaluate(`setbpm(90)\ntext('ok')`)).toBeUndefined();
  expect(await engine.evaluate(`setbpm(200)\ntext(`)).toBeTruthy();
  expect(await engine.evaluate(`text('a').fmap(() => { throw new Error('lazy') })`)).toContain('lazy');
  expect(engine.bpm()).toBeCloseTo(90);
  await new Promise((resolve) => setTimeout(resolve, 250)); // cycle 0 starts after the clock latency
  expect(engine.frame().words.map((w) => w.text)).toEqual(['ok']);
  engine.stop();
  expect(engine.frame().words).toEqual([]);
});

it('undoes a tempo change made by code that then fails', async () => {
  const engine = createEngine();
  await engine.evaluate(`text('ok')`);
  expect(await engine.evaluate(`setcpm(200)\nnonEsiste()`)).toBeTruthy();
  expect(engine.bpm()).toBeCloseTo(120);
  engine.stop();
});

it('goes back to the previous version when an error shows up later', async () => {
  let now = 0;
  const engine = createEngine(() => now);
  await engine.evaluate(`text('prima')`);
  await engine.evaluate(`text('dopo').fmap((v) => v).withHap((h) => { if (h.whole.begin >= 6) throw new Error('tardi'); return h })`);
  now = 60;
  await new Promise((resolve) => setTimeout(resolve, 200)); // let the clock tick
  const frame = engine.frame();
  expect(frame.error).toContain('tardi');
  expect(frame.words.map((w) => w.text)).toEqual(['prima']);
  engine.stop();
});

it('reads colour, rotation, kaleidoscope and trail, with limits', async () => {
  const [word] = await scene(`text('a').color("#ff0000").rot(.25).kaleid(99).trail(2)`, 0);
  expect(word).toMatchObject({ color: '#ff0000', rot: 0.25, kaleid: 24, trail: 0.98 });
  expect((await scene(`text('a')`, 0))[0]).toMatchObject({ color: '#fff', rot: 0, kaleid: 0, trail: 0 });
});

it('reads split and animation, with the age of the event', async () => {
  const [word] = await scene(`text('ab').split("letters").enter("up").stagger(.05)`, 1.25);
  expect(word).toMatchObject({ split: 'letters', enter: 'up', stagger: 0.05, age: 0.25, duration: 1 });
});

it('reports a misspelled preset and keeps the previous version', async () => {
  const engine = createEngine();
  await engine.evaluate(`text('ok')`);
  expect(await engine.evaluate(`text('a').enter("upp")`)).toContain('upp');
  engine.stop();
});

it('spreads each* patterns along the pieces, moving with time', async () => {
  const code = `text('ab').split("letters").eachColor("red blue").eachRot(.1)`;
  const colors = async (cycle: number) => {
    const [word] = await scene(code, cycle);
    return layout(word, (t) => t.length).map((p) => [p.color, p.rot]);
  };
  expect(await colors(0.1)).toEqual([['red', 0.1], ['blue', 0.1]]);
  expect(await colors(0.6)).toEqual([['blue', 0.1], ['red', 0.1]]);
});

it('follows the song line by line, restarting the entrance', async () => {
  Object.assign(song, { lines: ["l'alba / non dorme", 'seconda_riga'], index: 0, since: 0 });
  const code = `text(line).enter("up").color("red cyan")`;
  expect((await scene(code, 40.25))[0]).toMatchObject({ text: "l'alba\nnon dorme", age: 40.25, duration: Infinity });
  Object.assign(song, { index: 1, since: 41 });
  expect((await scene(code, 41.05))[0]).toMatchObject({ text: 'seconda_riga', color: 'red' });
  expect((await scene(code, 41.05))[0].age).toBeCloseTo(0.05);
});

it('hands each event to the output when the words reach that cycle', async () => {
  const getTime = () => performance.now() / 1000;
  const due: { begin: number; time: number }[] = [];
  const engine = createEngine(getTime, (hap, time) => due.push({ begin: Number(hap.whole.begin), time }));
  await engine.evaluate('text("a b c d e f g h")');
  await new Promise((resolve) => setTimeout(resolve, 900));
  const now = getTime();
  const { cycle } = engine.frame();
  expect(due.length).toBeGreaterThan(2);
  // default tempo: half a cycle per second
  for (const { begin, time } of due) expect(cycle + (time - SCHEDULE_LAG - now) * 0.5).toBeCloseTo(begin, 2);
  engine.stop();
});
