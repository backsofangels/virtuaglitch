import { beforeAll, expect, it } from 'vitest';
import * as core from '@strudel/core';
import { transpiler } from '@strudel/transpiler';
import { loadScope } from '../src/engine/scope';
import { sceneAt } from '../src/engine/scene';
import { cameraAt } from '../src/render/camera';

beforeAll(loadScope);

// the strongest movement in a short stretch: the shake swings through zero
const strength = async (code: string, cycle: number) => {
  const { pattern } = await core.evaluate(code, transpiler);
  return Math.max(
    ...Array.from({ length: 20 }, (_, i) => {
      const at = cycle + i * 0.003;
      const { x, y } = cameraAt({ cycle: at, words: sceneAt(pattern, at) });
      return Math.hypot(x, y);
    }),
  );
};

it('a shake hits and dies out, again at every event', async () => {
  const code = 'text("a").shake("1 1")';
  expect(await strength(code, 0.001)).toBeGreaterThan(30);
  expect(await strength(code, 0.4)).toBeLessThan(15);
  expect(await strength(code, 0.501)).toBeGreaterThan(30);
});

it('hits late in a word, and follows a continuous shake as it is', async () => {
  expect(await strength('text("a").shake("0 0 0 1")', 0.751)).toBeGreaterThan(30);
  expect(await strength('text("a").shake(sine.range(1, 1))', 0.4)).toBeGreaterThan(25);
  expect(await strength('text("a")', 0.4)).toBe(0);
});
