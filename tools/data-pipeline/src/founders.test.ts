import { describe, expect, it } from "vitest";
import { parseFounders } from "./founders";

const page = (founders: unknown[]) =>
  `<div data-page="${JSON.stringify({ props: { company: { founders } } }).replace(/"/g, "&quot;")}"></div>`;

describe("parseFounders", () => {
  it("reads active founders", () => {
    const html = page([
      {
        full_name: "A B",
        title: "CEO",
        founder_bio: null,
        linkedin_url: "https://l/a",
        is_active: true,
      },
      { full_name: "Gone", is_active: false },
    ]);
    expect(parseFounders(html)).toEqual([
      { name: "A B", title: "CEO", bio: "", linkedin_url: "https://l/a" },
    ]);
  });
  it("returns [] for pages without data", () => expect(parseFounders("<html></html>")).toEqual([]));
  it("returns [] for broken JSON", () =>
    expect(parseFounders('<div data-page="{oops"></div>')).toEqual([]));
});
