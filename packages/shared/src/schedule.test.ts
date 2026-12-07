import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, localDay, planSlots, SettingsSchema, withinCap } from "./schedule";

const S = DEFAULT_SETTINGS; // Asia/Kolkata (UTC+5:30), Tue-Thu, 09:30-11:30, cap 20, 3-8 min
const ist = (iso: string) => new Date(`${iso}+05:30`);
const mid = () => 0.5;

describe("planSlots", () => {
  it("spreads 5 drafts inside the window with 3-8 minute gaps", () => {
    const at = planSlots({ now: ist("2026-12-07T08:00:00"), count: 5, settings: S, taken: [] });
    expect(at).toHaveLength(5);
    expect(at[0]).toEqual(ist("2026-12-08T09:30:00")); // Monday now, so Tuesday opens the window
    for (const t of at) expect(localDay(t, S.timezone)).toBe("2026-12-8");
    for (let i = 1; i < at.length; i++) {
      const gap = (+at[i]! - +at[i - 1]!) / 1000;
      expect(gap).toBeGreaterThanOrEqual(180);
      expect(gap).toBeLessThanOrEqual(480);
    }
    expect(+at[4]!).toBeLessThanOrEqual(+ist("2026-12-08T11:30:00"));
  });

  it("skips weekends and non-send days", () => {
    const at = planSlots({ now: ist("2026-12-04T12:00:00"), count: 1, settings: S, taken: [] }); // Friday
    expect(at[0]).toEqual(ist("2026-12-08T09:30:00")); // next Tuesday
  });

  it("starts after 'now' when the window is already open", () => {
    const now = ist("2026-12-08T10:00:00");
    const [first] = planSlots({ now, count: 1, settings: S, taken: [] });
    expect(first).toEqual(now);
  });

  it("rolls to the next send day when today's window has closed", () => {
    const [first] = planSlots({
      now: ist("2026-12-08T12:00:00"),
      count: 1,
      settings: S,
      taken: [],
    });
    expect(first).toEqual(ist("2026-12-09T09:30:00"));
  });

  it("respects the daily cap, counting what is already scheduled", () => {
    const cap = { ...S, dailyCap: 3, minGapS: 60, maxGapS: 60 };
    const taken = [ist("2026-12-08T09:30:00"), ist("2026-12-08T09:31:00")];
    const at = planSlots({
      now: ist("2026-12-07T08:00:00"),
      count: 3,
      settings: cap,
      taken,
      rand: mid,
    });
    expect(at.map((t) => localDay(t, S.timezone))).toEqual(["2026-12-8", "2026-12-9", "2026-12-9"]);
    expect(at[0]).toEqual(ist("2026-12-08T09:32:00")); // after the latest taken slot + gap
  });

  it("spills to the next day when the window is full", () => {
    const tight = { ...S, minGapS: 3600, maxGapS: 3600 };
    const at = planSlots({ now: ist("2026-12-07T08:00:00"), count: 4, settings: tight, taken: [] });
    expect(at.map((t) => localDay(t, S.timezone))).toEqual([
      "2026-12-8",
      "2026-12-8",
      "2026-12-8",
      "2026-12-9",
    ]);
  });
});

describe("settings", () => {
  it("validates timezone, window and gaps", () => {
    expect(SettingsSchema.safeParse(S).success).toBe(true);
    expect(SettingsSchema.safeParse({ ...S, timezone: "Mars/Base" }).success).toBe(false);
    expect(SettingsSchema.safeParse({ ...S, windowStart: "12:00" }).success).toBe(false);
    expect(SettingsSchema.safeParse({ ...S, minGapS: 600 }).success).toBe(false);
  });
  it("withinCap counts the local day", () => {
    const taken = Array.from({ length: 20 }, () => ist("2026-12-08T10:00:00"));
    expect(withinCap(ist("2026-12-08T11:00:00"), taken, S)).toBe(false);
    expect(withinCap(ist("2026-12-09T11:00:00"), taken, S)).toBe(true);
  });
});
