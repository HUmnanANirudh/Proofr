import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createResumes } from "./resumes";
import { createStorage } from "./storage";

const pdf = (n: number) => new TextEncoder().encode(`%PDF-1.4 resume ${n}`);
let dir: string;
beforeEach(async () => void (dir = await mkdtemp(join(tmpdir(), "coldmail-"))));
afterEach(() => rm(dir, { recursive: true, force: true }));

describe("storage", () => {
  it("puts, gets, lists and deletes", async () => {
    const s = createStorage(dir);
    await s.put("a/b.txt", "hi");
    expect((await s.get("a/b.txt"))?.toString()).toBe("hi");
    expect(await s.list("a")).toEqual([join("a", "b.txt")]);
    await s.delete("a/b.txt");
    expect(await s.get("a/b.txt")).toBeNull();
    expect(await s.list("missing")).toEqual([]);
  });
  it("refuses keys that escape the folder", async () => {
    await expect(createStorage(dir).get("../secret")).rejects.toThrow(/invalid/);
  });
});

describe("resumes", () => {
  it("keeps several, the first is the default, one can replace it", async () => {
    const r = createResumes(createStorage(dir));
    const a = await r.add(1, "General", pdf(1));
    const b = await r.add(1, "Backend", pdf(2));
    expect([a.isDefault, b.isDefault]).toEqual([true, false]);
    expect(await r.setDefault(1, b.id)).toBe(true);
    expect((await r.list(1)).map((x) => x.isDefault)).toEqual([false, true]);
    expect((await r.resolve(1, null))?.label).toBe("Backend");
    expect((await r.resolve(1, a.id))?.label).toBe("General");
    expect(await r.resolve(1, "none")).toBeNull();
  });
  it("ignores a duplicate upload and rejects non-PDFs", async () => {
    const r = createResumes(createStorage(dir));
    const a = await r.add(1, "One", pdf(1));
    expect((await r.add(1, "Again", pdf(1))).id).toBe(a.id);
    await expect(r.add(1, "Bad", new TextEncoder().encode("hello"))).rejects.toThrow(/not a PDF/);
    expect(await r.list(1)).toHaveLength(1);
  });
  it("hands the default to another resume when it is removed", async () => {
    const r = createResumes(createStorage(dir));
    const a = await r.add(1, "A", pdf(1));
    await r.add(1, "B", pdf(2));
    expect(await r.remove(1, a.id)).toBe(true);
    const left = await r.list(1);
    expect(left.map((x) => [x.label, x.isDefault])).toEqual([["B", true]]);
    expect(await r.remove(1, "nope")).toBe(false);
  });
  it("survives concurrent uploads", async () => {
    const r = createResumes(createStorage(dir));
    await Promise.all([1, 2, 3, 4].map((n) => r.add(1, `R${n}`, pdf(n))));
    expect(await r.list(1)).toHaveLength(4);
  });
});
