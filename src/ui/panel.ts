// The tabbed panel under the editor: patterns, effects, reference, export, settings.
import type { Media } from '../render/media';
import { EXAMPLES, REFERENCE } from './library';
import { DEFAULTS, fromHash, parseProject, parseState, toHash, type Project, type Saved, type Settings } from './store';

const KEY = 'visuaglitch'; // the old name: changing it would lose what browsers have saved
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export interface Desk {
  read(): Project;
  write(project: Project): void;
  insert(code: string): void;
  tryOut(): void; // plays what was just loaded, unless the user's own work is on air
  apply(settings: Settings): void;
  png(done: (blob: Blob | null) => void): void;
  media: Media;
}

type Child = Node | string;
const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: Child[]) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

const download = (name: string, blob: Blob) => {
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

export function createPanel(desk: Desk) {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(KEY);
  } catch {
    // storage blocked: the app works, nothing is kept
  }
  const state = parseState(stored);
  let ready = false;

  const notice = (message: string) => ($('notice').querySelector('span')!.textContent = message);

  function persist() {
    if (!ready) return;
    state.current = desk.read();
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      notice('The browser does not allow saving: download the project from Export.');
    }
  }
  let timer: number | undefined;
  const changed = () => {
    clearTimeout(timer);
    timer = window.setTimeout(persist, 300);
  };
  window.addEventListener('pagehide', persist);

  // Anything that replaces code and song goes through here, so the work it replaces is kept.
  function load(project: Project, message: string) {
    const now = desk.read();
    // an untouched example or saved pattern can be opened again: it must not push out real work
    const kept = [...EXAMPLES, ...state.saved].some((p) => p.code === now.code && p.song === now.song);
    if (!kept) state.previous = { code: now.code, song: now.song };
    desk.write(project);
    notice(message);
    $('undo').hidden = kept;
    persist();
    listSaved();
  }
  $('undo').onclick = () => state.previous && load(state.previous, 'Previous work restored.');

  // tabs: click or arrows; clicking the open one folds the panel to give the editor room
  const tabs = [...document.querySelectorAll<HTMLButtonElement>('[role=tab]')];
  function select(tab: HTMLButtonElement) {
    for (const other of tabs) {
      const on = other === tab;
      other.setAttribute('aria-selected', String(on));
      other.tabIndex = on ? 0 : -1;
      $(other.getAttribute('aria-controls')!).hidden = !on;
    }
    $('panel').classList.remove('folded');
  }
  tabs.forEach((tab, i) => {
    tab.onclick = () => {
      if (tab.getAttribute('aria-selected') === 'true') $('panel').classList.toggle('folded');
      else select(tab);
    };
    tab.onkeydown = (event) => {
      const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      const next = tabs[(i + step + tabs.length) % tabs.length];
      select(next);
      next.focus();
    };
  });

  // patterns
  const patternRow = (pattern: Saved, remove?: () => void, duplicate?: () => void, then = () => {}) => {
    const open = h('button', { className: 'item', onclick: () => (load(pattern, `Loaded "${pattern.name}".`), then()) }, pattern.name);
    const row = h('li', {}, open);
    if (remove) {
      // two clicks: the first only asks
      const del = h('button', { className: 'quiet' }, 'Delete');
      del.onclick = () => (del.textContent === 'Confirm' ? remove() : (del.textContent = 'Confirm'));
      del.onblur = () => (del.textContent = 'Delete');
      if (duplicate) row.append(h('button', { className: 'quiet', onclick: duplicate }, 'Duplicate'));
      row.append(del);
    }
    return row;
  };
  function listSaved() {
    const changedList = () => {
      listSaved();
      persist();
    };
    const rows = state.saved.map((pattern, i) =>
      patternRow(
        pattern,
        () => {
          state.saved.splice(i, 1);
          changedList();
        },
        () => {
          let name = `${pattern.name} copy`;
          for (let n = 2; state.saved.some((p) => p.name === name); n++) name = `${pattern.name} copy ${n}`;
          state.saved.splice(i + 1, 0, { ...pattern, name });
          changedList();
        },
      ),
    );
    if (!rows.length) rows.push(h('li', { className: 'hint' }, 'None yet: give it a name and save.'));
    if (state.previous) rows.push(patternRow({ name: 'Previous work', ...state.previous }));
    $('saved').replaceChildren(...rows);
  }
  $('save').onsubmit = (event) => {
    event.preventDefault();
    const name = $<HTMLInputElement>('save-name').value.trim();
    if (!name) return;
    const at = state.saved.findIndex((p) => p.name === name);
    const pattern = { name, ...desk.read() };
    if (at < 0) state.saved.push(pattern);
    else state.saved[at] = pattern;
    listSaved();
    notice(at < 0 ? `Saved "${name}".` : `Updated "${name}".`);
    persist();
  };
  $('new').onclick = () => load({ code: 'text("hello")\n', song: '' }, 'New pattern.');
  $('examples').replaceChildren(...EXAMPLES.map((pattern) => patternRow(pattern, undefined, undefined, desk.tryOut)));
  listSaved();

  // another open tab saved something: take its list, so ours does not overwrite it
  window.addEventListener('storage', (event) => {
    if (event.key !== KEY) return;
    state.saved = parseState(event.newValue).saved;
    listSaved();
  });

  // effects and reference come from the same table
  $('effect-list').replaceChildren(
    ...REFERENCE.filter((entry) => entry.insert).map((entry) =>
      h(
        'li',
        {},
        h('button', { className: 'item', onclick: () => desk.insert(entry.insert!) }, h('b', {}, entry.name), h('span', {}, entry.info)),
      ),
    ),
  );
  function listReference(query = '') {
    const found = REFERENCE.filter((e) => `${e.name} ${e.group} ${e.info}`.toLowerCase().includes(query.trim().toLowerCase()));
    $('functions').replaceChildren(
      ...found.flatMap((entry, i) => [
        ...(found[i - 1]?.group === entry.group ? [] : [h('h2', {}, entry.group)]),
        h('dt', {}, h('b', {}, entry.name), ` ${entry.args}`),
        h('dd', {}, entry.info, h('code', {}, entry.example)),
      ]),
      ...(found.length ? [] : [h('p', { className: 'hint' }, 'No function with this name.')]),
    );
  }
  $<HTMLInputElement>('search').oninput = (event) => listReference((event.target as HTMLInputElement).value);
  listReference();

  // export
  $('save-file').onclick = () =>
    download('virtuaglitch.json', new Blob([JSON.stringify(desk.read(), null, 2)], { type: 'application/json' }));
  const file = $<HTMLInputElement>('file');
  $('open-file').onclick = () => file.click();
  file.onchange = async () => {
    const chosen = file.files?.[0];
    if (!chosen) return;
    const project = chosen.size < 1_000_000 ? parseProject(await chosen.text()) : undefined;
    file.value = '';
    if (project) load(project, `Opened ${chosen.name}. Read the code before applying it.`);
    else notice(`${chosen.name} is not a virtuaglitch project.`);
  };
  $('share').onclick = async () => {
    const url = location.href.split('#')[0] + toHash(desk.read());
    try {
      await navigator.clipboard.writeText(url);
      notice('Link copied.');
    } catch {
      prompt('Copy the link', url);
    }
  };
  $('png').onclick = () => desk.png((blob) => blob && download('virtuaglitch.png', blob));

  // pictures and videos
  function listMedia() {
    const rows = desk.media.names().map((name) =>
      h(
        'li',
        {},
        h('span', { className: 'name' }, name),
        h('button', { className: 'quiet', onclick: () => desk.insert(`.fill("${name}")`) }, 'In letters'),
        h('button', { className: 'quiet', onclick: () => desk.insert(`.backdrop("${name}")`) }, 'Backdrop'),
        h('button', { className: 'quiet', onclick: () => desk.insert(`.knockout("${name}")`) }, 'Knockout'),
        h('button', { className: 'quiet', onclick: () => desk.media.remove(name) }, 'Delete'),
      ),
    );
    $('media-list').replaceChildren(...(rows.length ? rows : [h('li', { className: 'hint' }, 'No files.')]));
  }
  const mediaFile = $<HTMLInputElement>('media-file');
  $('add-media').onclick = () => mediaFile.click();
  mediaFile.onchange = async () => {
    for (const chosen of mediaFile.files ?? []) {
      const { name, kept } = await desk.media.add(chosen);
      notice(kept ? `Added "${name}".` : `"${name}" works now, but the browser will not keep it.`);
    }
    mediaFile.value = '';
  };
  listMedia();

  // settings
  const input = (id: keyof Settings) => $<HTMLInputElement>(id);
  function showSettings() {
    for (const key of Object.keys(DEFAULTS) as (keyof Settings)[]) {
      const value = state.settings[key];
      if (typeof value === 'boolean') input(key).checked = value;
      else input(key).value = String(value);
    }
  }
  for (const key of Object.keys(DEFAULTS) as (keyof Settings)[]) {
    input(key).onchange = () => {
      const field = input(key);
      const value = field.type === 'checkbox' ? field.checked : key === 'fontSize' ? Number(field.value) : field.value;
      // same validation as for a saved state
      state.settings = parseState(JSON.stringify({ settings: { ...state.settings, [key]: value } })).settings;
      showSettings();
      desk.apply(state.settings);
      persist();
    };
  }

  // A shared link never runs by itself: it fills the editor and waits.
  function openLink() {
    const project = fromHash(location.hash);
    if (!project) return;
    history.replaceState(null, '', location.pathname + location.search);
    load(project, 'Project from a link: read the code before applying it.');
  }
  window.addEventListener('hashchange', openLink);

  return {
    notice,
    changed,
    listMedia,
    /** Call once the editor exists: brings back the last session, then opens a shared link. */
    start() {
      showSettings();
      desk.apply(state.settings);
      if (state.current) desk.write(state.current);
      ready = true;
      openLink();
    },
  };
}
