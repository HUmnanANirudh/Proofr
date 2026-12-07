import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";

/** Local file storage (D-025). One interface, so S3/R2 can replace it without touching callers. */
export type Storage = {
  put(key: string, data: Uint8Array | string): Promise<void>;
  get(key: string): Promise<Buffer | null>;
  list(prefix: string): Promise<string[]>;
  delete(key: string): Promise<void>;
};

export function createStorage(root = process.env.STORAGE_DIR || "./storage"): Storage {
  const base = resolve(root);
  const path = (key: string) => {
    const p = resolve(base, key);
    if (p !== base && !p.startsWith(base + sep)) throw new Error("invalid storage key");
    return p;
  };
  return {
    async put(key, data) {
      await mkdir(dirname(path(key)), { recursive: true });
      await writeFile(path(key), data);
    },
    async get(key) {
      return readFile(path(key)).catch((e: NodeJS.ErrnoException) => {
        if (e.code === "ENOENT") return null;
        throw e;
      });
    },
    async list(prefix) {
      const names = await readdir(path(prefix)).catch((e: NodeJS.ErrnoException) => {
        if (e.code === "ENOENT") return [];
        throw e;
      });
      return names.map((n) => join(prefix, n));
    },
    async delete(key) {
      await rm(path(key), { force: true });
    },
  };
}
