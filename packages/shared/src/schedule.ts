import { z } from "zod";

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "use HH:MM");

export const SettingsSchema = z
  .object({
    timezone: z.string().refine((tz) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: tz });
        return true;
      } catch {
        return false;
      }
    }, "unknown timezone"),
    days: z.array(z.number().int().min(0).max(6)).min(1), // 0 = Sunday
    windowStart: hhmm,
    windowEnd: hhmm,
    dailyCap: z.number().int().min(1).max(100),
    minGapS: z.number().int().min(0).max(3600),
    maxGapS: z.number().int().min(0).max(3600),
  })
  .refine((s) => s.windowStart < s.windowEnd, { message: "window must end after it starts" })
  .refine((s) => s.minGapS <= s.maxGapS, { message: "min gap must not exceed max gap" });
export type Settings = z.infer<typeof SettingsSchema>;

/** D-024 defaults: Tue-Thu, 09:30-11:30 recipient time, 20 a day, 3-8 minutes apart. */
export const DEFAULT_SETTINGS: Settings = {
  timezone: "Asia/Kolkata",
  days: [2, 3, 4],
  windowStart: "09:30",
  windowEnd: "11:30",
  dailyCap: 20,
  minGapS: 180,
  maxGapS: 480,
};

export const ScheduleRequestSchema = z.object({
  draftIds: z.array(z.number().int()).min(1).max(50),
  at: z.string().datetime().optional(), // an exact time instead of the next free slot
});

export const SEND_JOB_STATUSES = ["queued", "sending", "sent", "failed", "cancelled"] as const;
export const SendJobSchema = z.object({
  id: z.number(),
  personId: z.number(),
  name: z.string(),
  company: z.string(),
  subject: z.string(),
  scheduledAt: z.string(),
  status: z.enum(SEND_JOB_STATUSES),
  attempts: z.number(),
  lastError: z.string().nullable(),
});
export type SendJob = z.infer<typeof SendJobSchema>;

type Local = { y: number; m: number; d: number; weekday: number; minutes: number };

function localParts(at: Date, timeZone: string): Local {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      weekday: "short",
    })
      .formatToParts(at)
      .map((x) => [x.type, x.value]),
  );
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday!);
  return {
    y: +p.year!,
    m: +p.month!,
    d: +p.day!,
    weekday,
    minutes: +p.hour! * 60 + +p.minute!,
  };
}

const asUtc = (l: Local) => Date.UTC(l.y, l.m - 1, l.d, 0, l.minutes);

/** The UTC instant at which a wall clock reads y-m-d + minutes in `timeZone`. */
function zonedToUtc(y: number, m: number, d: number, minutes: number, timeZone: string): Date {
  const wall = Date.UTC(y, m - 1, d, 0, minutes);
  let at = wall;
  for (let i = 0; i < 2; i++) at += wall - asUtc(localParts(new Date(at), timeZone)); // twice, for DST edges
  return new Date(at);
}

export const localDay = (at: Date, timeZone: string) => {
  const l = localParts(at, timeZone);
  return `${l.y}-${l.m}-${l.d}`;
};

const toMinutes = (hhmm: string) => +hhmm.slice(0, 2) * 60 + +hhmm.slice(3);

/**
 * Next free send times: only on allowed weekdays, inside the window (recipient-local time), at most
 * `dailyCap` per day counting `taken`, each at least minGap and at most maxGap after the previous one.
 */
export function planSlots(opts: {
  now: Date;
  count: number;
  settings: Settings;
  taken: Date[];
  rand?: () => number;
}): Date[] {
  const { now, count, settings: s, rand = Math.random } = opts;
  const gap = () => (s.minGapS + rand() * (s.maxGapS - s.minGapS)) * 1000;
  const today = localParts(now, s.timezone);
  const planned: Date[] = [];
  const all = [...opts.taken];

  for (let offset = 0; offset < 90 && planned.length < count; offset++) {
    const day = new Date(Date.UTC(today.y, today.m - 1, today.d + offset));
    if (!s.days.includes(day.getUTCDay())) continue;
    const [y, m, d] = [day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate()];
    const start = zonedToUtc(y, m, d, toMinutes(s.windowStart), s.timezone);
    const end = zonedToUtc(y, m, d, toMinutes(s.windowEnd), s.timezone);
    const key = localDay(start, s.timezone);
    const same = all.filter((t) => localDay(t, s.timezone) === key);
    let used = same.length;
    let cursor = Math.max(start.getTime(), now.getTime());
    if (same.length) cursor = Math.max(cursor, Math.max(...same.map(Number)) + gap());
    while (planned.length < count && used < s.dailyCap && cursor <= end.getTime()) {
      planned.push(new Date(cursor));
      all.push(new Date(cursor));
      used++;
      cursor += gap();
    }
  }
  return planned;
}

/** True if one more send at `at` would stay within the daily cap. */
export const withinCap = (at: Date, taken: Date[], s: Settings) =>
  taken.filter((t) => localDay(t, s.timezone) === localDay(at, s.timezone)).length < s.dailyCap;
