import { repl, evalScope, silence } from '@strudel/core';
import { transpiler } from '@strudel/transpiler';
import { fixApostrophes } from './preprocess';
import { loadScope, song } from './scope';
import { sceneAt, type Moment, type Word } from './scene';

// 1 cycle = 4 beats
const cpsOf = (bpm: number) => bpm / 240;

// Strudel's clock hands an event a time this much after frame() reaches its cycle: its 0.1 s
// latency minus its 0.05 s tick. A test fails if an update changes it.
export const SCHEDULE_LAG = 0.05;

/** What was on screen that long ago, for motion blur. */
export type Before = (seconds: number) => Moment;

export interface Frame {
  cycle: number;
  words: Word[];
  before?: Before; // absent when nothing plays
  error?: string;
}

// Sound is injected: the engine only says when each event is due.
export function createEngine(
  getTime = () => performance.now() / 1000,
  output: (hap: any, time: number, cps: number) => unknown = () => {},
  delay: () => number = () => 0, // seconds the words wait, so that they show when the sound is heard
) {
  let error: string | undefined;
  let pattern: any;
  let previous: any;
  let pendingBpm: number | undefined;

  const strudel = repl({
    getTime,
    transpiler,
    onSchedule: output, // for sound: visuals are pulled every frame instead
    onEvalError: (e: Error) => (error = e.message),
    // Runs before the swap: throwing here keeps the previous pattern playing.
    editPattern: (next: any) => {
      const from = Math.floor(strudel.scheduler.now());
      // Strudel hides errors raised while querying, so try a few cycles first
      for (let i = 0; i < 4; i++) next.queryArc(from + i, from + i + 1, { propagateExceptions: true });
      previous = pattern;
      pattern = next;
      return next;
    },
  });

  // where the words are: the clock, minus the delay
  const position = () => strudel.scheduler.now() - delay() * strudel.scheduler.cps;

  return {
    async evaluate(code: string): Promise<string | undefined> {
      await loadScope();
      // applied only if the whole code is good
      await evalScope({ setbpm: (bpm: number) => ((pendingBpm = Number(bpm)), (globalThis as any).silence) });
      pendingBpm = undefined;
      error = undefined;
      if (!strudel.scheduler.started) Object.assign(song, { since: 0, last: undefined }); // the clock restarts from zero
      const cps = strudel.scheduler.cps; // setcps/setcpm act at once: undo them on error
      await strudel.evaluate(fixApostrophes(code));
      if (error) strudel.scheduler.setCps(cps);
      else if (pendingBpm !== undefined) this.setBpm(pendingBpm);
      return error;
    },
    setBpm(bpm: number) {
      if (Number.isFinite(bpm) && bpm > 0) strudel.scheduler.setCps(cpsOf(bpm));
    },
    bpm: (): number => strudel.scheduler.cps * 240,
    stop: () => strudel.stop(),
    running: (): boolean => strudel.scheduler.started,
    /** The song, one line per row. Returns where we are in it. */
    setSong(text: string) {
      song.lines = text.replace(/\s+$/, '').split('\n');
      song.index = Math.min(song.index, song.lines.length - 1);
      return { index: song.index, count: song.lines.length };
    },
    step(delta: number) {
      const index = Math.min(song.lines.length - 1, Math.max(0, song.index + delta));
      if (index !== song.index) {
        const now = strudel.scheduler.started ? position() : 0;
        song.last = now ? { line: song.lines[song.index] ?? '', since: song.since, until: now } : undefined;
        song.index = index;
        song.since = now;
      }
      return { index, count: song.lines.length };
    },
    frame(): Frame {
      if (!strudel.scheduler.started || !pattern) return { cycle: 0, words: [] };
      const cycle = position();
      if (cycle < 0) return { cycle, words: [] }; // clock latency: cycle 0 not reached yet
      try {
        const words = sceneAt(pattern, cycle);
        const { cps } = strudel.scheduler;
        const before: Before = (seconds) => {
          const then = Math.max(0, cycle - seconds * cps);
          try {
            return { cycle: then, words: sceneAt(pattern, then) };
          } catch {
            return { cycle, words };
          }
        };
        return { cycle, words, before };
      } catch (e) {
        // failed later than the dry run reached: go back to the previous version
        [pattern, previous] = [previous, undefined];
        void strudel.scheduler.setPattern(pattern ?? silence, true); // the sound goes back too
        const words = pattern ? sceneAt(pattern, cycle) : [];
        return { cycle, words, error: (e as Error).message };
      }
    },
  };
}
