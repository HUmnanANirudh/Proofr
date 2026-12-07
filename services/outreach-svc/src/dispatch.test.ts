import { beforeEach, describe, expect, it, vi } from "vitest";

const sendMail = vi.fn();
const queue: unknown[][] = [];
const sets: Record<string, unknown>[] = [];

// A chainable stand-in for drizzle: every await consumes the next queued result.
const chain: Record<string, unknown> = new Proxy(
  {},
  {
    get: (_t, key) => {
      if (key === "then") return (ok: (v: unknown) => void) => ok(queue.shift() ?? []);
      if (key === "set") return (v: Record<string, unknown>) => (sets.push(v), chain);
      return () => chain;
    },
  },
);

vi.mock("@proofr/db", async (orig) => ({
  ...(await orig<object>()),
  getDb: () => chain,
}));
vi.mock("./mail", () => ({ sendMail }));
const files: Record<string, Buffer> = { "resumes/1/a.pdf": Buffer.from("%PDF-1.4") };
vi.mock("@proofr/storage", () => ({
  createResumes: () => ({ read: async (k: string) => files[k] ?? null, resolve: async () => null }),
}));

const { authorised, dispatch } = await import("./scheduler");

const job = {
  id: 1,
  user_id: 1,
  person_id: 7,
  draft_id: 3,
  subject: "Hi",
  body: "Body",
  attempts: 1,
};
// Awaits in order: claim, replied check, best email, person, latest event, insert event, update job.
const happy = () =>
  queue.push([job], [], [{ address: "founder@real.com" }], [{ name: "Asha" }], [], [], []);

beforeEach(() => {
  queue.length = 0;
  sets.length = 0;
  sendMail.mockReset().mockResolvedValue({});
  process.env.TEST_RECIPIENT = "me@test.dev";
  delete process.env.SAFE_MODE;
});

describe("dispatch", () => {
  it("sends to TEST_RECIPIENT, never the founder, while SAFE_MODE is on", async () => {
    happy();
    expect(await dispatch()).toMatchObject({ sent: 1, failed: 0 });
    expect(sendMail.mock.calls[0]![0].to).toBe("me@test.dev");
    expect(sendMail.mock.calls[0]![0].text).toContain("SAFE MODE");
    expect(sets.at(-1)).toMatchObject({ status: "sent" });
  });

  it("refuses to send when SAFE_MODE has no TEST_RECIPIENT", async () => {
    delete process.env.TEST_RECIPIENT;
    happy();
    const r = await dispatch();
    expect(sendMail).not.toHaveBeenCalled();
    expect(r).toMatchObject({ sent: 0, retried: 1 });
    expect(sets.at(-1)).toMatchObject({
      status: "queued",
      lastError: expect.stringMatching(/TEST_RECIPIENT/),
    });
  });

  it("retries a failed send, then marks it failed after the last attempt", async () => {
    sendMail.mockRejectedValue(new Error("smtp down"));
    happy();
    expect(await dispatch()).toMatchObject({ retried: 1, failed: 0 });
    queue.length = 0;
    queue.push(
      [{ ...job, attempts: 3 }],
      [],
      [{ address: "f@x.com" }],
      [{ name: "A" }],
      [],
      [],
      [],
    );
    expect(await dispatch()).toMatchObject({ retried: 0, failed: 1 });
    expect(sets.at(-1)).toMatchObject({ status: "failed", lastError: "smtp down" });
  });

  it("cancels a job whose person has replied", async () => {
    queue.push([job], [{ status: "replied" }], []);
    expect(await dispatch()).toMatchObject({ cancelled: 1, sent: 0 });
    expect(sendMail).not.toHaveBeenCalled();
  });
});

describe("resume attachment", () => {
  const withResume = (path: string) =>
    queue.push(
      [{ ...job, resume_path: path }],
      [],
      [{ address: "f@x.com" }],
      [{ name: "A" }],
      [],
      [],
      [],
    );

  it("attaches the copied resume to a scheduled send", async () => {
    withResume("resumes/1/a.pdf");
    expect(await dispatch()).toMatchObject({ sent: 1 });
    expect(sendMail.mock.calls[0]![0].attachments).toEqual([
      { filename: "Resume.pdf", content: files["resumes/1/a.pdf"] },
    ]);
  });

  it("does not send when the resume file has gone missing", async () => {
    withResume("resumes/1/gone.pdf");
    expect(await dispatch()).toMatchObject({ sent: 0, retried: 1 });
    expect(sendMail).not.toHaveBeenCalled();
    expect(sets.at(-1)).toMatchObject({
      lastError: expect.stringMatching(/resume file is missing/),
    });
  });
});

describe("authorised", () => {
  it("fails closed without a secret and checks it otherwise", () => {
    expect(authorised("x", undefined)).toBe(false);
    expect(authorised(undefined, "s3cret")).toBe(false);
    expect(authorised("wrong", "s3cret")).toBe(false);
    expect(authorised("s3cret", "s3cret")).toBe(true);
  });
});
