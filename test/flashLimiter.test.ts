import { expect, it } from 'vitest';
import { FlashLimiter } from '../src/render/flashLimiter';

const black = new Array(64).fill(0);
const white = new Array(64).fill(1);

// frames at 60 fps, image inverted `rate` times per second; returns shown changes in the first second
const shownChanges = (rate: number) => {
  const limiter = new FlashLimiter();
  let shown = black;
  let changes = 0;
  for (let f = 0; f < 60; f++) {
    const grid = Math.floor((f / 60) * rate) % 2 ? white : black;
    if (limiter.allow(f / 60, grid) && grid !== shown) {
      shown = grid;
      changes++;
    }
  }
  return changes;
};

it('lets slow changes through', () => expect(shownChanges(4)).toBe(3));
it('caps a strobe at 3 flashes per second', () => expect(shownChanges(30)).toBe(6));
it('ignores small areas', () => {
  const limiter = new FlashLimiter();
  const dot = black.map((_, i) => (i < 3 ? 1 : 0));
  for (let f = 0; f < 60; f++) expect(limiter.allow(f / 60, f % 2 ? dot : black)).toBe(true);
});
