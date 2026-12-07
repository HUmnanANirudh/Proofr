import { describe, expect, it, vi } from "vitest";
import type { PersonListItem } from "@coldmail/shared";

const person = (
  id: number,
  name: string,
  c: Partial<PersonListItem["company"]>,
): PersonListItem => ({
  id,
  name,
  title: "Founder",
  location: null,
  education: [],
  pastCompanies: [],
  company: {
    id,
    name: `Co${id}`,
    sector: "Fintech",
    stage: "Seed",
    city: "Bengaluru",
    isHiring: false,
    oneLiner: "Payments for all",
    ...c,
  },
  email: null,
});
const pool = [
  person(1, "Asha Rao", {}),
  person(2, "Ravi Iyer", { sector: "Health", city: "Mumbai", isHiring: true }),
  ...Array.from({ length: 40 }, (_, i) => person(10 + i, `Filler ${i}`, { sector: "Edtech" })),
];
vi.mock("./people", () => ({ listPeople: async () => pool }));

const { explore } = await import("./explore");
const base = { page: 0 };

describe("explore", () => {
  it("filters by text, sector, city and hiring", async () => {
    expect((await explore({ ...base, q: "asha" })).items.map((p) => p.id)).toEqual([1]);
    expect(
      (await explore({ ...base, q: "payments", sector: "Health" })).items.map((p) => p.id),
    ).toEqual([2]);
    expect((await explore({ ...base, city: "Mumbai" })).total).toBe(1);
    expect((await explore({ ...base, hiring: "true" })).items.map((p) => p.id)).toEqual([2]);
  });
  it("pages results and lists the facets from the whole pool", async () => {
    const first = await explore(base);
    expect(first.items).toHaveLength(30);
    expect(first.total).toBe(42);
    expect((await explore({ page: 1 })).items).toHaveLength(12);
    expect(first.facets.sectors).toEqual(["Edtech", "Fintech", "Health"]);
  });
});
