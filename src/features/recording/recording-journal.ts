/**
 * Keeps a recording in the browser while it's being made, so a take cut off by
 * the tab closing, a reload or leaving the page can be offered back next time,
 * as the mobile app does. Audio arrives in one-second chunks; each is written
 * as it comes. Nothing here leaves the browser.
 */

export interface RecoveredTake {
  file: File;
  seconds: number;
  startedAt: number;
}

interface TakeMeta {
  key: string;
  startedAt: number;
  mimeType: string;
  seconds: number;
  chunks: number;
}

export interface JournalStorage {
  putMeta(meta: TakeMeta): Promise<void>;
  getMeta(key: string): Promise<TakeMeta | undefined>;
  putChunk(key: string, index: number, blob: Blob): Promise<void>;
  getChunks(key: string, count: number): Promise<Blob[]>;
  clear(key: string): Promise<void>;
}

function extension(mimeType: string) {
  if (mimeType.includes("webm")) return "webm";
  if (mimeType.includes("ogg")) return "ogg";
  return "mp4";
}

export function createRecordingJournal(storage: () => JournalStorage | null) {
  // Writes for one take run in order: a chunk must not land after the take was cleared.
  const queues = new Map<string, Promise<unknown>>();
  const metas = new Map<string, TakeMeta>();
  const run = (key: string, work: (store: JournalStorage) => Promise<unknown>) => {
    const store = storage();
    if (!store) return Promise.resolve();
    const next = (queues.get(key) ?? Promise.resolve())
      .then(() => work(store))
      .catch(() => undefined);
    queues.set(key, next);
    return next;
  };

  return {
    /** A new take replaces whatever was kept under this key. */
    start(key: string, mimeType: string) {
      const meta: TakeMeta = { key, startedAt: Date.now(), mimeType, seconds: 0, chunks: 0 };
      metas.set(key, meta);
      return run(key, async (store) => {
        await store.clear(key);
        await store.putMeta(meta);
      });
    },
    add(key: string, blob: Blob, seconds: number) {
      const meta = metas.get(key);
      if (!meta || !blob.size) return Promise.resolve();
      const index = meta.chunks++;
      meta.seconds = seconds;
      const snapshot = { ...meta };
      return run(key, async (store) => {
        await store.putChunk(key, index, blob);
        await store.putMeta(snapshot);
      });
    },
    /** The take was saved, handed over or thrown away: forget it. */
    finish(key: string) {
      metas.delete(key);
      return run(key, (store) => store.clear(key));
    },
    async recover(key: string): Promise<RecoveredTake | null> {
      const store = storage();
      if (!store) return null;
      await queues.get(key);
      try {
        const meta = await store.getMeta(key);
        if (!meta?.chunks) return null;
        const chunks = await store.getChunks(key, meta.chunks);
        const type = meta.mimeType.split(";")[0].trim() || "audio/webm";
        const blob = new Blob(chunks, { type });
        if (!blob.size) return null;
        return {
          file: new File([blob], `recording-${meta.startedAt}.${extension(type)}`, { type }),
          seconds: meta.seconds,
          startedAt: meta.startedAt,
        };
      } catch {
        return null;
      }
    },
  };
}

const DB_NAME = "memento-recordings";
const META = "takes";
const CHUNKS = "chunks";
let database: Promise<IDBDatabase> | null = null;

function openDatabase() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(META, { keyPath: "key" });
      request.result.createObjectStore(CHUNKS);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch((error) => {
    database = null;
    throw error;
  });
  return database;
}

async function transact<T>(
  stores: string[],
  mode: IDBTransactionMode,
  work: (transaction: IDBTransaction) => IDBRequest<T> | void,
): Promise<T | undefined> {
  const db = await openDatabase();
  return new Promise<T | undefined>((resolve, reject) => {
    const transaction = db.transaction(stores, mode);
    const request = work(transaction);
    transaction.oncomplete = () => resolve(request ? request.result : undefined);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

const chunkKey = (key: string, index: number) => `${key}#${String(index).padStart(6, "0")}`;

const indexedDbJournal: JournalStorage = {
  putMeta: async (meta) => {
    await transact([META], "readwrite", (t) => t.objectStore(META).put(meta));
  },
  getMeta: (key) => transact<TakeMeta>([META], "readonly", (t) => t.objectStore(META).get(key)),
  putChunk: async (key, index, blob) => {
    await transact([CHUNKS], "readwrite", (t) => t.objectStore(CHUNKS).put(blob, chunkKey(key, index)));
  },
  getChunks: async (key, count) => {
    const blobs = await transact<Blob[]>([CHUNKS], "readonly", (t) =>
      t.objectStore(CHUNKS).getAll(IDBKeyRange.bound(chunkKey(key, 0), chunkKey(key, count - 1))),
    );
    return blobs ?? [];
  },
  clear: async (key) => {
    await transact([META, CHUNKS], "readwrite", (t) => {
      t.objectStore(META).delete(key);
      t.objectStore(CHUNKS).delete(IDBKeyRange.bound(`${key}#`, `${key}#￿`));
    });
  },
};

/** The browser's journal; a no-op where IndexedDB isn't available. */
export const recordingJournal = createRecordingJournal(() =>
  typeof indexedDB === "undefined" ? null : indexedDbJournal,
);
