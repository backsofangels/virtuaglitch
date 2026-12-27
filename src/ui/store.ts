// What survives a reload, and what travels in files and links. No DOM here: tested in Node.

export interface Project {
  code: string;
  song: string;
}
export interface Saved extends Project {
  name: string;
}
export const FORMATS = { '16:9': [1920, 1080], '9:16': [1080, 1920], '1:1': [1080, 1080] } as const;
export interface Settings {
  fontSize: number;
  lineNumbers: boolean;
  wrap: boolean;
  format: keyof typeof FORMATS;
  background: string;
}
export interface State {
  current?: Project;
  /** Work that was replaced by a pattern, a file or a link. */
  previous?: Project;
  saved: Saved[];
  settings: Settings;
}

export const DEFAULTS: Settings = { fontSize: 14, lineNumbers: true, wrap: false, format: '16:9', background: '#000000' };

const isProject = (p: any): p is Project => typeof p?.code === 'string' && typeof p?.song === 'string';
const json = (text: string): any => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/** Files and links come from outside: only the two expected strings get through. */
export function parseProject(text: string): Project | undefined {
  const p = json(text);
  return isProject(p) ? { code: p.code, song: p.song } : undefined;
}

export function parseState(text: string | null): State {
  const raw = json(text ?? '');
  const s = raw?.settings ?? {};
  const pick = <K extends keyof Settings>(key: K, ok: boolean): Settings[K] => (ok ? s[key] : DEFAULTS[key]);
  return {
    current: isProject(raw?.current) ? raw.current : undefined,
    previous: isProject(raw?.previous) ? raw.previous : undefined,
    saved: Array.isArray(raw?.saved) ? raw.saved.filter((p: any) => typeof p?.name === 'string' && isProject(p)) : [],
    settings: {
      fontSize: pick('fontSize', s.fontSize >= 11 && s.fontSize <= 24),
      lineNumbers: pick('lineNumbers', typeof s.lineNumbers === 'boolean'),
      wrap: pick('wrap', typeof s.wrap === 'boolean'),
      format: pick('format', Object.hasOwn(FORMATS, s.format)),
      background: pick('background', /^#[0-9a-f]{6}$/i.test(s.background)),
    },
  };
}

// base64url, so the project can sit after the # of an address (never sent to the server)
export function toHash(project: Project): string {
  const bytes = new TextEncoder().encode(JSON.stringify(project));
  const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
  return '#p=' + btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

export function fromHash(hash: string): Project | undefined {
  if (!hash.startsWith('#p=')) return undefined;
  try {
    const binary = atob(hash.slice(3).replaceAll('-', '+').replaceAll('_', '/'));
    return parseProject(new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0))));
  } catch {
    return undefined;
  }
}
