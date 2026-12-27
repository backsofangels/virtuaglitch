// Pictures and videos picked by the user, kept in this browser (IndexedDB) and referred to by name.
export type Picture = HTMLImageElement | HTMLVideoElement;

const open = () =>
  new Promise<IDBDatabase>((done, fail) => {
    const request = indexedDB.open('visuaglitch', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('media');
    request.onsuccess = () => done(request.result);
    request.onerror = () => fail(request.error);
  });

const inStore = async <T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) => {
  const database = await open();
  return new Promise<T>((done, fail) => {
    const transaction = database.transaction('media', mode);
    const request = run(transaction.objectStore('media'));
    transaction.oncomplete = () => done(request.result);
    transaction.onerror = transaction.onabort = () => fail(transaction.error);
  }).finally(() => database.close());
};

/** A name usable inside "...": letters first (digits alone would be read as a number) and not taken. */
export function mediaName(file: string, taken: string[] = []) {
  let base = file.replace(/\.[^.]*$/, '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]/g, '') || 'file';
  if (/^\d/.test(base)) base = `file${base}`;
  let name = base;
  for (let n = 2; taken.includes(name); n++) name = `${base}${n}`;
  return name;
}

export function createMedia(changed: () => void, unreadable: (name: string) => void) {
  const pictures = new Map<string, Picture>();

  function use(name: string, blob: Blob) {
    drop(name);
    const video = blob.type.startsWith('video/');
    const element: Picture = video ? Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true }) : new Image();
    element.onerror = () => unreadable(name);
    element.src = URL.createObjectURL(blob);
    pictures.set(name, element);
    changed();
  }
  function drop(name: string) {
    const element = pictures.get(name);
    if (!element) return;
    element.onerror = null;
    if (element instanceof HTMLVideoElement) element.pause();
    URL.revokeObjectURL(element.src);
    pictures.delete(name);
  }

  return {
    names: () => [...pictures.keys()],
    get: (name: string) => pictures.get(name),
    /** Returns the name to use in the code, and whether it will survive a reload. */
    async add(file: File) {
      const name = mediaName(file.name, [...pictures.keys()]);
      use(name, file);
      try {
        await inStore('readwrite', (store) => store.put(file, name));
        return { name, kept: true };
      } catch {
        return { name, kept: false };
      }
    },
    async remove(name: string) {
      drop(name);
      changed();
      await inStore('readwrite', (store) => store.delete(name)).catch(() => {});
    },
    async restore() {
      try {
        const names = await inStore('readonly', (store) => store.getAllKeys());
        for (const name of names) use(String(name), await inStore<Blob>('readonly', (store) => store.get(name)));
      } catch {
        // storage blocked: nothing to bring back
      }
    },
  };
}
export type Media = ReturnType<typeof createMedia>;
