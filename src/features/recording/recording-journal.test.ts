import { describe, expect, it } from "vitest";
import { createRecordingJournal, type JournalStorage } from "./recording-journal";

function memoryStorage(): JournalStorage {
  const metas = new Map<string, Parameters<JournalStorage["putMeta"]>[0]>();
  const chunks = new Map<string, Blob>();
  return {
    putMeta: async (meta) => void metas.set(meta.key, { ...meta }),
    getMeta: async (key) => metas.get(key),
    putChunk: async (key, index, blob) => void chunks.set(`${key}#${index}`, blob),
    getChunks: async (key, count) =>
      Array.from({ length: count }, (_, index) => chunks.get(`${key}#${index}`)).filter((blob): blob is Blob => !!blob),
    clear: async (key) => {
      metas.delete(key);
      for (const chunk of [...chunks.keys()]) if (chunk.startsWith(`${key}#`)) chunks.delete(chunk);
    },
  };
}

const text = (file: File) =>
  new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.readAsText(file);
  });

describe("recording journal", () => {
  it("gives back a take that was never finished, in order", async () => {
    const storage = memoryStorage();
    const journal = createRecordingJournal(() => storage);
    void journal.start("overview:u1", "audio/webm;codecs=opus");
    void journal.add("overview:u1", new Blob(["one "]), 1);
    await journal.add("overview:u1", new Blob(["two"]), 2);

    // A new page load: a fresh journal over the same storage.
    const take = await createRecordingJournal(() => storage).recover("overview:u1");
    expect(take?.seconds).toBe(2);
    expect(take?.file.type).toBe("audio/webm");
    expect(take?.file.name).toMatch(/\.webm$/);
    expect(await text(take!.file)).toBe("one two");
  });

  it("forgets a take once it's finished, and a new take replaces an old one", async () => {
    const storage = memoryStorage();
    const journal = createRecordingJournal(() => storage);
    void journal.start("story:u1", "audio/webm");
    void journal.add("story:u1", new Blob(["old"]), 1);
    void journal.start("story:u1", "audio/webm");
    void journal.add("story:u1", new Blob(["new"]), 1);
    expect(await text((await journal.recover("story:u1"))!.file)).toBe("new");
    await journal.finish("story:u1");
    expect(await journal.recover("story:u1")).toBeNull();
  });

  it("does nothing where the browser has no storage", async () => {
    const journal = createRecordingJournal(() => null);
    await journal.start("k", "audio/webm");
    await journal.add("k", new Blob(["x"]), 1);
    expect(await journal.recover("k")).toBeNull();
  });
});
