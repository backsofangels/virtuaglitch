import { javascript } from '@codemirror/lang-javascript';
import { oneDark } from '@codemirror/theme-one-dark';
import { redo } from '@codemirror/commands';
import { Compartment } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import { basicSetup, EditorView } from 'codemirror';
import { insertCall, nextBlock } from './insert';
import { createPanel } from './panel';
import { EXAMPLES } from './library';
import { FORMATS } from './store';
import { audioDelay, audioTime, missingSound, play, startAudio } from '../audio/audio';
import { createEngine } from '../engine/engine';
import { createMedia } from '../render/media';
import { createRenderer } from '../render/renderer';
import { FONTS } from '../engine/fonts';
import '@fontsource/anton/400.css';
import '@fontsource/bebas-neue/400.css';
import '@fontsource-variable/oswald';
import '@fontsource-variable/playfair-display';
import '@fontsource/space-mono/400.css';
import '@fontsource/space-mono/700.css';
import '@fontsource-variable/caveat';
import '@fontsource/rubik-glitch/400.css';
import './style.css';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const bpm = $<HTMLInputElement>('bpm');
const limit = $<HTMLInputElement>('limit');

const runButton = $<HTMLButtonElement>('run');
const stop = $<HTMLButtonElement>('stop');
const beats = [...$('beats').children];

// listed before oneDark so that it wins: the editor sits on the desk's own surface
const deskTheme = EditorView.theme({
  '&': { backgroundColor: 'var(--well)' },
  '.cm-gutters': { backgroundColor: 'var(--well)', border: 'none' },
  '.cm-scroller': { fontFamily: 'var(--code)', lineHeight: '1.6' },
  '&.cm-focused': { outline: 'none' },
});

// reconfigured from the settings tab
const look = new Compartment();

const editor = new EditorView({
  doc: EXAMPLES[0].code,
  extensions: [
    look.of([]),
    basicSetup,
    keymap.of([{ key: 'Ctrl-Shift-z', run: redo }]), // as on strudel.cc: on Windows it is not there by default
    javascript(),
    deskTheme,
    oneDark,
    EditorView.updateListener.of((update) => {
      if (!update.docChanged) return;
      runButton.classList.add('dirty');
      panel.changed();
    }),
  ],
  parent: $('editor'),
});
const engine = createEngine(audioTime, play, audioDelay);
let mediaChanged = () => {};
let mediaBroken = (_name: string) => {};
const media = createMedia(
  () => mediaChanged(),
  (name) => mediaBroken(name),
);
const renderer = createRenderer($<HTMLCanvasElement>('canvas'), media);

const lyrics = $<HTMLTextAreaElement>('lyrics');
let songWaiting = false;
let onAir = ''; // the code last applied
const showLine = ({ index, count }: { index: number; count: number }) =>
  ($('where').textContent = `line ${index + 1} of ${count}`);
lyrics.oninput = () => {
  songWaiting = false;
  showLine(engine.setSong(lyrics.value));
  panel.changed();
};
$('prev').onclick = () => showLine(engine.step(-1));
$('next').onclick = () => showLine(engine.step(1));
showLine(engine.setSong(lyrics.value));

const panel = createPanel({
  read: () => ({ code: editor.state.doc.toString(), song: lyrics.value }),
  write({ code, song }) {
    editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: code } });
    lyrics.value = song;
    // on air, nothing changes until Apply: the new song waits like the new code
    songWaiting = engine.running();
    if (!songWaiting) showLine(engine.setSong(song));
  },
  insert(call) {
    const { doc, selection } = editor.state;
    const next = insertCall(doc.toString(), doc.lineAt(selection.main.head).number - 1, call);
    editor.dispatch({ changes: { from: 0, to: doc.length, insert: next.code }, selection: { anchor: next.end }, scrollIntoView: true });
    editor.focus();
  },
  tryOut() {
    if (engine.running() && !EXAMPLES.some(({ code }) => code === onAir)) return;
    engine.stop(); // from the first word
    if (songWaiting) showLine(engine.setSong(lyrics.value));
    songWaiting = false;
    while (engine.step(-1).index); // and the first line
    showLine(engine.step(-1));
    void run();
  },
  apply({ fontSize, lineNumbers, wrap, format, background }) {
    editor.dispatch({
      effects: look.reconfigure([
        EditorView.theme({
          '&': { fontSize: `${fontSize}px` },
          ...(lineNumbers ? {} : { '.cm-gutters': { display: 'none' } }),
        }),
        wrap ? EditorView.lineWrapping : [],
      ]),
    });
    renderer.setOutput(FORMATS[format][0], FORMATS[format][1], background);
  },
  png: (done) => renderer.png(done),
  media,
});
mediaChanged = panel.listMedia;
mediaBroken = (name) => panel.notice(`"${name}" cannot be opened: the browser does not support this format.`);
panel.start();
media.restore();

// performance view: only the video output
const hideDesk = (hidden: boolean) => {
  document.body.classList.toggle('performing', hidden);
  $('show').hidden = !hidden;
};
$('hide').onclick = () => hideDesk(true);
$('show').onclick = () => hideDesk(false);
// on stage the buttons stay invisible until the pointer moves or touches
let idle: number | undefined;
for (const type of ['pointermove', 'pointerdown'] as const)
  $('stage').addEventListener(type, () => {
    document.body.classList.add('awake');
    clearTimeout(idle);
    idle = window.setTimeout(() => document.body.classList.remove('awake'), 2000);
  });

const showError = (message = '') =>
  ($('error').textContent = message && engine.running() ? `${message}\nThe previous version stays on air.` : message);

async function run() {
  // a sound engine that fails must not stop the words
  await startAudio().catch((e) => console.warn('audio unavailable', e));
  const code = editor.state.doc.toString();
  const error = await engine.evaluate(code);
  showError(error);
  bpm.value = String(Math.round(engine.bpm()));
  if (error) return;
  onAir = code;
  if (songWaiting) showLine(engine.setSong(lyrics.value));
  songWaiting = false;
  runButton.classList.remove('dirty');
  $('guide').hidden = true;
}

runButton.onclick = run;
stop.onclick = () => engine.stop();
$('full').onclick = () => $('stage').requestFullscreen();
bpm.onchange = () => engine.setBpm(Number(bpm.value));

// capture phase on window: works in fullscreen and wins over the editor's own bindings
window.addEventListener(
  'keydown',
  (event) => {
    const ctrl = event.ctrlKey || event.metaKey;
    // Ctrl+Alt is AltGr on Windows, which types characters
    const alt = event.altKey && !ctrl;
    const jump = (direction: 1 | -1) => () => {
      const at = nextBlock(editor.state.doc.toString(), editor.state.selection.main.head, direction);
      if (at === undefined) return;
      editor.dispatch({ selection: { anchor: at }, scrollIntoView: true });
      editor.focus();
    };
    // PageDown/PageUp are also what presentation clickers send
    const action =
      (ctrl || alt) && event.key === 'Enter' ? run
      : (ctrl || alt) && event.key === '.' ? () => engine.stop()
      : alt && event.code === 'KeyW' ? jump(1)
      : alt && event.code === 'KeyQ' ? jump(-1)
      : ctrl && event.shiftKey && event.key.toLowerCase() === 'h' ? () => hideDesk(!document.body.classList.contains('performing'))
      : event.key === 'PageDown' ? () => showLine(engine.step(1))
      : event.key === 'PageUp' ? () => showLine(engine.step(-1))
      : undefined;
    if (!action) return;
    event.preventDefault();
    event.stopPropagation();
    action();
  },
  true,
);

// canvas does not wait for web fonts by itself
// 'ł' brings in the latin-ext file too
await Promise.all(
  Object.values(FONTS).flatMap(({ family, max }) =>
    ['a', 'ł'].map((sample) => document.fonts.load(`${Math.min(700, max)} 100px "${family}"`, sample)),
  ),
);

let lastRuntimeError: string | undefined;
let heldAt = -Infinity;
function loop(ms: number) {
  const { words, cycle, before, error } = engine.frame();
  if (error && error !== lastRuntimeError) showError(error);
  lastRuntimeError = error;
  if (!renderer.draw(words, cycle, ms / 1000, limit.checked, before)) heldAt = ms;

  // kept for a second: a message that blinks every frame cannot be read
  const missing = renderer.missing();
  const sound = missingSound();
  const held = missing ? `missing file "${missing}" (Media tab)` : sound ? `unknown sound "${sound}"` : !limit.checked ? 'protection off' : ms - heldAt < 1000 ? 'flashes held back' : '';
  if ($('held').textContent !== held) $('held').textContent = held;

  const running = engine.running();
  stop.disabled = !running;
  // as on strudel.cc: once the clock runs, the same button swaps the code without stopping it
  const label = running ? 'Update' : 'Apply';
  if ($('run-label').textContent !== label) {
    $('run-label').textContent = label;
    runButton.title = `${label} the code (Ctrl+Enter)`;
  }
  const beat = running && cycle >= 0 ? Math.floor((cycle % 1) * beats.length) : -1;
  beats.forEach((segment, i) => segment.classList.toggle('on', i === beat));
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
