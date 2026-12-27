import { expect, it } from 'vitest';
import { createEngine } from '../src/engine/engine';
import { insertCall, nextBlock } from '../src/ui/insert';
import { EXAMPLES, REFERENCE } from '../src/ui/library';

const add = (code: string, line: number) => insertCall(code, line, '.glitch(1)').code;

it('adds at the end of the chain the cursor is in', () => {
  const code = 'text("a")\n  .x(.2) // nota\n\n$: text("b")\n';
  const first = 'text("a")\n  .x(.2) // nota\n  .glitch(1)\n\n$: text("b")\n';
  expect(add(code, 0)).toBe(first);
  expect(add(code, 1)).toBe(first);
  expect(add(code, 3)).toBe('text("a")\n  .x(.2) // nota\n\n$: text("b")\n  .glitch(1)\n');
});

it('finds the text from any other line, or makes one', () => {
  expect(add('setbpm(90)\n\ntext("a")', 0)).toBe('setbpm(90)\n\ntext("a")\n  .glitch(1)');
  expect(add('', 0)).toBe('text("hello")\n  .glitch(1)');
  const { code, end } = insertCall('text("a")', 0, '.glitch(1)');
  expect(code.slice(0, end)).toBe(code);
});

it('jumps between the $: blocks, wrapping around', () => {
  const code = '$: a\nb\n$: c\n';
  expect([nextBlock(code, 0, 1), nextBlock(code, 7, 1), nextBlock(code, 7, -1), nextBlock(code, 0, -1)]).toEqual([7, 0, 0, 7]);
  expect(nextBlock('text("a")', 0, 1)).toBeUndefined();
});

it('gives working code for every effect on every example', async () => {
  const engine = createEngine();
  for (const { code } of EXAMPLES)
    for (const { insert } of REFERENCE.filter((e) => e.insert))
      for (const line of [0, code.split('\n').length - 1]) {
        const next = add(code, line).replace('.glitch(1)', insert!);
        expect([next, await engine.evaluate(next)]).toEqual([next, undefined]);
        // one line added, nothing else touched
        const added = next.split('\n');
        const without = (i: number) => added.filter((_, j) => j !== i).join('\n').trimEnd();
        expect(added.some((l, i) => l === `  ${insert}` && without(i) === code.trimEnd())).toBe(true);
      }
  engine.stop();
});
