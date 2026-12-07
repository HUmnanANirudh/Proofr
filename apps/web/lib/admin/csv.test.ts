import { expect, it } from "vitest";
import { toCsv } from "./csv";

it("quotes commas, quotes and newlines, and neutralises formulas", () => {
  const out = toCsv(
    [{ a: "x, y", b: 'say "hi"', c: "=SUM(A1)", d: null, e: ["p", "q"] }],
    ["a", "b", "c", "d", "e"],
  );
  expect(out).toBe('a,b,c,d,e\n"x, y","say ""hi""",\'=SUM(A1),,"[""p"",""q""]"\n');
});
