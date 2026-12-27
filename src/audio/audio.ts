// Sound: Strudel's superdough engine, its synths and a small CC0 drum kit (public/samples/SOURCES.txt).
import { SCHEDULE_LAG } from '../engine/engine';
import { getAudioContext, getSound, initAudio, loadBuffer, registerSynthSounds, samples, soundAlias, superdough } from 'superdough';

const KIT = ['sd', 'hh', 'oh', 'cp', 'cb', 'ht', 'lt'];

/** The clock of words and sounds alike: seconds of audio time. */
export const audioTime = (): number => getAudioContext().currentTime;

let unknown: { name: string; at: number } | undefined;
/** A sound the code asked for in the last two seconds and we do not have. */
export const missingSound = () => (unknown && performance.now() - unknown.at < 2000 ? unknown.name : undefined);

let ready: Promise<void> | undefined;
/** Call from a click or a key press: browsers keep audio off until then. */
export function startAudio(): Promise<void> {
  // every time, and before any await: the browser may have suspended it, and with it the clock
  void getAudioContext().resume();
  return (ready ??= (async () => {
    await initAudio();
    registerSynthSounds();
    soundAlias('sbd', 'bd'); // the kick is synthesized
    const base = new URL('samples/', document.baseURI).href;
    await samples(Object.fromEntries(KIT.map((name) => [name, `${name}.wav`])), base);
    // loaded now, or the first hits are dropped; a file that fails only silences its own sound
    await Promise.allSettled(KIT.map((name) => loadBuffer(`${base}${name}.wav`, getAudioContext(), name)));
  })());
}

/** Plays the events that ask for a sound. Words, which have no s or note, stay silent. */
export async function play(hap: any, time: number, cps: number): Promise<void> {
  const value = hap.value;
  if (!value || typeof value !== 'object' || ![value.s, value.note, value.n, value.freq].some((v) => v !== undefined)) return;
  const name = value.s === undefined ? undefined : value.bank ? `${value.bank}_${value.s}` : String(value.s);
  if (name !== undefined && !['-', '~', '_'].includes(name) && !getSound(name)) {
    unknown = { name, at: performance.now() };
    return;
  }
  // heard when the word shows: undo the clock's lag and the sound card's delay, never into the past
  const ac = getAudioContext();
  const at = Math.max(time - SCHEDULE_LAG - (ac.outputLatency || 0), ac.currentTime + 0.005);
  // superdough writes into the value it gets
  await superdough({ ...value }, at, hap.duration / cps, cps, hap.whole?.begin.valueOf());
}
