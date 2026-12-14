// Everything the device keeps: the runs, their video files and a few settings.
// IndexedDB, because a film of a run is tens of megabytes.

import type { Run } from "./types";

const NAME = "run-monitor";
const VERSION = 1;

let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (opening) return opening;
  opening = new Promise((resolve, reject) => {
    const req = indexedDB.open(NAME, VERSION);
    req.onupgradeneeded = () => {
      const d = req.result;
      if (!d.objectStoreNames.contains("runs")) d.createObjectStore("runs", { keyPath: "id" });
      if (!d.objectStoreNames.contains("videos")) d.createObjectStore("videos");
      if (!d.objectStoreNames.contains("kv")) d.createObjectStore("kv");
    };
    req.onsuccess = () => {
      const d = req.result;
      // another tab upgrading the schema must not be blocked by this one
      d.onversionchange = () => {
        d.close();
        opening = null;
      };
      resolve(d);
    };
    req.onerror = () => {
      opening = null;
      reject(req.error ?? new Error("Speicher lässt sich nicht öffnen"));
    };
  });
  return opening;
}

type StoreName = "runs" | "videos" | "kv";

async function tx<T>(store: StoreName, mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await open();
  return new Promise<T>((resolve, reject) => {
    const t = d.transaction(store, mode);
    const req = work(t.objectStore(store));
    let value: T;
    req.onsuccess = () => {
      value = req.result;
    };
    // resolve on complete, not on success: only then is the write on disk
    t.oncomplete = () => resolve(value);
    t.onerror = () => reject(t.error ?? req.error ?? new Error("Speichern fehlgeschlagen"));
    t.onabort = () => reject(t.error ?? new Error("Speichern abgebrochen (zu wenig Platz?)"));
  });
}

export const db = {
  allRuns: () => tx<Run[]>("runs", "readonly", (s) => s.getAll()),
  putRun: (run: Run) => tx("runs", "readwrite", (s) => s.put(run)).then(() => undefined),
  deleteRun: (id: string) => tx("runs", "readwrite", (s) => s.delete(id)).then(() => undefined),

  getVideo: (id: string) => tx<Blob | undefined>("videos", "readonly", (s) => s.get(id)),
  putVideo: (id: string, blob: Blob) => tx("videos", "readwrite", (s) => s.put(blob, id)).then(() => undefined),
  deleteVideo: (id: string) => tx("videos", "readwrite", (s) => s.delete(id)).then(() => undefined),

  get: <T>(key: string) => tx<T | undefined>("kv", "readonly", (s) => s.get(key)),
  set: (key: string, value: unknown) => tx("kv", "readwrite", (s) => s.put(value, key)).then(() => undefined),
  del: (key: string) => tx("kv", "readwrite", (s) => s.delete(key)).then(() => undefined),
};

/** Ask the browser not to clear this storage when space gets tight. */
export async function keepStorage(): Promise<void> {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch {
    /* not every browser has it */
  }
}
