import readme from '../README.md?raw';
import { expect, it } from 'vitest';
import { mediaName } from '../src/render/media';
import { createEngine } from '../src/engine/engine';
import { OWN_NAMES } from '../src/engine/scope';
import { EXAMPLES, REFERENCE } from '../src/ui/library';
import { DEFAULTS, fromHash, parseProject, parseState, toHash } from '../src/ui/store';

it('round trips a project through a link, accents included', () => {
  const project = { code: `text("l'alba è qui 🌅")`, song: 'città\nperché' };
  expect(fromHash(toHash(project))).toEqual(project);
  expect(toHash(project)).toMatch(/^#p=[\w-]+$/);
});

it('rejects what is not a project', () => {
  for (const bad of ['', 'x', '[]', 'null', '{"code":1,"song":""}']) expect(parseProject(bad)).toBeUndefined();
  expect(fromHash('#p=%%%')).toBeUndefined();
  expect(parseProject('{"code":"a","song":"b","extra":1}')).toEqual({ code: 'a', song: 'b' });
});

it('survives a damaged saved state', () => {
  expect(parseState('{oops')).toEqual({ current: undefined, previous: undefined, saved: [], settings: DEFAULTS });
  const state = parseState('{"saved":[{"name":"a","code":"","song":""},{"name":2}],"settings":{"fontSize":999,"format":"9:16"}}');
  expect(state.saved).toHaveLength(1);
  expect(state.settings).toEqual({ ...DEFAULTS, format: '9:16' });
});

it('documents every function we add', () => {
  const documented = REFERENCE.map((entry) => entry.name);
  expect(OWN_NAMES.filter((name) => !documented.includes(name))).toEqual([]);
});

it('runs every example, pattern and insertable effect', async () => {
  const engine = createEngine();
  const codes = [
    ...EXAMPLES.map((p) => p.code),
    ...REFERENCE.map((e) => e.example),
    ...REFERENCE.filter((e) => e.insert).map((e) => `text("a")${e.insert}`),
  ];
  for (const code of codes) expect([code, await engine.evaluate(code)]).toEqual([code, undefined]);
  engine.stop();
});

it('gives media names that work inside the code and never collide', () => {
  expect(mediaName('Foto Città.PNG')).toBe('fotocitta');
  expect(mediaName('20240512_183012.mp4')).toBe('file20240512183012');
  expect(mediaName('foto.jpg', ['foto', 'foto2'])).toBe('foto3');
});

it('runs every code block of the README', async () => {
  const blocks = [...readme.matchAll(/```js\r?\n([\s\S]*?)```/g)].map((m) => m[1]);
  expect(blocks.length).toBeGreaterThan(5);
  const engine = createEngine();
  for (const code of blocks) expect([code, await engine.evaluate(code)]).toEqual([code, undefined]);
  engine.stop();
});
