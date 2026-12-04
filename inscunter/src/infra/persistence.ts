// Speicher auf dem Gerät: IndexedDB für Zustand und hochgeladene Dateien.
// Geht IndexedDB nicht (privates Fenster, gesperrter Speicher), bleibt alles
// für diese Sitzung im Arbeitsspeicher und die App läuft trotzdem.

import type { Persistence } from "../app/ports";

export type { Persistence };

export function createMemoryPersistence(): Persistence {
  const kv = new Map<string, unknown>();
  const blobs = new Map<string, Blob>();
  return {
    durable: false,
    async load<T>(key: string) {
      return kv.get(key) as T | undefined;
    },
    async save<T>(key: string, value: T) {
      kv.set(key, value);
    },
    async remove(key: string) {
      kv.delete(key);
    },
    async putBlob(id, blob) {
      blobs.set(id, blob);
    },
    async getBlob(id) {
      return blobs.get(id);
    },
    async deleteBlob(id) {
      blobs.delete(id);
    },
    async clear() {
      kv.clear();
      blobs.clear();
    },
  };
}

const DB_NAME = "inscunter";
const DB_VERSION = 1;
const KV = "kv";
const BLOBS = "blobs";

function openDb(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = factory.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(KV)) db.createObjectStore(KV);
      if (!db.objectStoreNames.contains(BLOBS)) db.createObjectStore(BLOBS);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB lässt sich nicht öffnen"));
    req.onblocked = () => reject(new Error("IndexedDB ist blockiert"));
  });
}

function run<T>(db: IDBDatabase, store: string, mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const req = work(tx.objectStore(store));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error ?? req.error);
    tx.onabort = () => reject(tx.error ?? new Error("Speichern abgebrochen"));
  });
}

export function createIndexedDbPersistence(db: IDBDatabase): Persistence {
  return {
    durable: true,
    load<T>(key: string) {
      return run<T | undefined>(db, KV, "readonly", (s) => s.get(key) as IDBRequest<T | undefined>);
    },
    async save<T>(key: string, value: T) {
      await run(db, KV, "readwrite", (s) => s.put(value, key));
    },
    async remove(key: string) {
      await run(db, KV, "readwrite", (s) => s.delete(key));
    },
    async putBlob(id, blob) {
      await run(db, BLOBS, "readwrite", (s) => s.put(blob, id));
    },
    getBlob(id) {
      return run<Blob | undefined>(db, BLOBS, "readonly", (s) => s.get(id) as IDBRequest<Blob | undefined>);
    },
    async deleteBlob(id) {
      await run(db, BLOBS, "readwrite", (s) => s.delete(id));
    },
    async clear() {
      await run(db, KV, "readwrite", (s) => s.clear());
      await run(db, BLOBS, "readwrite", (s) => s.clear());
    },
  };
}

/**
 * Öffnet den Gerätespeicher. Schlägt das fehl, kommt ein Speicher zurück,
 * der nur für diese Sitzung hält.
 */
export async function openPersistence(factory?: IDBFactory): Promise<Persistence> {
  try {
    const f = factory ?? (typeof indexedDB !== "undefined" ? indexedDB : undefined);
    if (!f) return createMemoryPersistence();
    const db = await Promise.race([
      openDb(f),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Zeitüberschreitung")), 2500)),
    ]);
    const p = createIndexedDbPersistence(db);
    // Probe: manche Umgebungen öffnen die Datenbank, verweigern aber das Schreiben.
    await p.save("__probe", 1);
    return p;
  } catch {
    return createMemoryPersistence();
  }
}

/**
 * Hält hochgeladene Dateien zusätzlich im Arbeitsspeicher. So bleibt ein
 * eben hochgeladenes Bild sichtbar, auch wenn das Gerät das Speichern
 * verweigert (Speicher voll, privates Fenster).
 */
export function withBlobCache(inner: Persistence): Persistence {
  const cache = new Map<string, Blob>();
  return {
    durable: inner.durable,
    load: (key) => inner.load(key),
    save: (key, value) => inner.save(key, value),
    remove: (key) => inner.remove(key),
    async putBlob(id, blob) {
      cache.set(id, blob);
      await inner.putBlob(id, blob);
    },
    async getBlob(id) {
      const hit = cache.get(id);
      if (hit) return hit;
      const blob = await inner.getBlob(id);
      if (blob) cache.set(id, blob);
      return blob;
    },
    async deleteBlob(id) {
      cache.delete(id);
      await inner.deleteBlob(id);
    },
    async clear() {
      cache.clear();
      await inner.clear();
    },
  };
}
