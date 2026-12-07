import { createHash, randomUUID } from "node:crypto";
import { ResumeSchema, type Resume } from "@coldmail/shared";
import { z } from "zod";
import { createStorage, type Storage } from "./storage";

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

const dir = (userId: number) => `resumes/${userId}`;
const fileKey = (userId: number, id: string) => `${dir(userId)}/${id}.pdf`;

/** Resumes per user: `resumes/<userId>/<id>.pdf` plus an `index.json` with label, default and time. */
export function createResumes(storage: Storage = createStorage()) {
  const indexKey = (userId: number) => `${dir(userId)}/index.json`;
  let writing: Promise<unknown> = Promise.resolve(); // index.json is read-modify-write: one at a time

  const read = async (userId: number): Promise<Resume[]> => {
    const raw = await storage.get(indexKey(userId));
    return raw ? z.array(ResumeSchema).parse(JSON.parse(raw.toString())) : [];
  };
  const write = (userId: number, list: Resume[]) =>
    storage.put(indexKey(userId), JSON.stringify(list, null, 2));
  const change = <T>(userId: number, fn: (list: Resume[]) => Promise<T> | T): Promise<T> => {
    const run = writing.then(async () => {
      const list = await read(userId);
      const out = await fn(list);
      await write(userId, list);
      return out;
    });
    writing = run.catch(() => undefined);
    return run;
  };

  return {
    list: read,

    /** Adds a PDF. The same file uploaded twice returns the existing entry. The first one becomes the default. */
    add: (userId: number, label: string, bytes: Uint8Array) =>
      change(userId, async (list) => {
        if (bytes.length > MAX_RESUME_BYTES) throw new Error("PDF must be under 5 MB");
        if (Buffer.from(bytes.subarray(0, 5)).toString() !== "%PDF-")
          throw new Error("That file is not a PDF");
        const sha256 = createHash("sha256").update(bytes).digest("hex");
        const same = list.find((r) => r.sha256 === sha256);
        if (same) return same;
        const resume: Resume = {
          id: randomUUID(),
          label: label.trim().slice(0, 80) || "Resume",
          isDefault: list.length === 0,
          uploadedAt: new Date().toISOString(),
          sha256,
        };
        await storage.put(fileKey(userId, resume.id), bytes);
        list.push(resume);
        return resume;
      }),

    setDefault: (userId: number, id: string) =>
      change(userId, (list) => {
        if (!list.some((r) => r.id === id)) return false;
        for (const r of list) r.isDefault = r.id === id;
        return true;
      }),

    remove: (userId: number, id: string) =>
      change(userId, async (list) => {
        const i = list.findIndex((r) => r.id === id);
        if (i < 0) return false;
        const [gone] = list.splice(i, 1);
        await storage.delete(fileKey(userId, id));
        if (gone!.isDefault && list[0]) list[0].isDefault = true;
        return true;
      }),

    /** `null` means the default resume; `"none"` means no attachment. */
    async resolve(userId: number, choice: string | null) {
      if (choice === "none") return null;
      const list = await read(userId);
      const r = choice ? list.find((x) => x.id === choice) : list.find((x) => x.isDefault);
      return r ? { key: fileKey(userId, r.id), label: r.label } : null;
    },

    read: (key: string) => storage.get(key),
  };
}
export type Resumes = ReturnType<typeof createResumes>;
