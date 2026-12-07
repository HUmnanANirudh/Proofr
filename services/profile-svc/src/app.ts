import { createDb, userProfile } from "@coldmail/db";
import { createService, ExtractRequestSchema, UserProfileSchema } from "@coldmail/shared";
import { createResumes } from "@coldmail/storage";
import { eq } from "drizzle-orm";
import { extractText, getDocumentProxy } from "unpdf";
import { extractProfile } from "./extract";

const MAX_PDF = 5 * 1024 * 1024;
const USER = 1; // the demo user (D-018)
const resumes = createResumes();
let cached: ReturnType<typeof createDb>["db"] | undefined;
const getDb = () => (cached ??= createDb().db); // lazy: importing the app never needs DATABASE_URL

export const app = createService("profile");

app.post("/profile/parse", async (c) => {
  const file = (await c.req.parseBody())["file"];
  if (!(file instanceof File)) return c.json({ error: "file is required" }, 400);
  if (file.size > MAX_PDF) return c.json({ error: "PDF must be under 5 MB" }, 413);
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const pdf = await getDocumentProxy(bytes.slice()); // pdf.js takes ownership of its buffer
    const { text } = await extractText(pdf, { mergePages: true });
    await resumes.add(USER, file.name.replace(/\.pdf$/i, ""), bytes); // the CV also joins the library
    return c.json({ text });
  } catch {
    return c.json({ error: "Could not read this PDF" }, 422);
  }
});

app.post("/profile/extract", async (c) => {
  const body = ExtractRequestSchema.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "invalid request" }, 400);
  const { profile, usedLlm } = await extractProfile(body.data);
  c.header("x-used-llm", String(usedLlm));
  return c.json(profile);
});

app.get("/profile", async (c) => {
  const [row] = await getDb().select().from(userProfile).limit(1);
  return row ? c.json(UserProfileSchema.parse(row.data)) : c.json({ error: "no profile yet" }, 404);
});

app.put("/profile", async (c) => {
  const body = UserProfileSchema.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "invalid profile" }, 400);
  const db = getDb();
  const [row] = await db.select({ id: userProfile.id }).from(userProfile).limit(1);
  if (row)
    await db
      .update(userProfile)
      .set({ data: body.data, updatedAt: new Date() })
      .where(eq(userProfile.id, row.id));
  else await db.insert(userProfile).values({ data: body.data });
  return c.json(body.data);
});

app.get("/resumes", async (c) => c.json(await resumes.list(USER)));

app.post("/resumes", async (c) => {
  const form = await c.req.parseBody();
  const file = form["file"];
  if (!(file instanceof File)) return c.json({ error: "file is required" }, 400);
  if (file.size > MAX_PDF) return c.json({ error: "PDF must be under 5 MB" }, 413);
  const label = typeof form["label"] === "string" ? form["label"] : file.name;
  try {
    return c.json(await resumes.add(USER, label, new Uint8Array(await file.arrayBuffer())), 201);
  } catch (e) {
    return c.json({ error: (e as Error).message }, 422);
  }
});

app.put("/resumes/:id/default", async (c) =>
  (await resumes.setDefault(USER, c.req.param("id")))
    ? c.json(await resumes.list(USER))
    : c.json({ error: "resume not found" }, 404),
);

app.delete("/resumes/:id", async (c) =>
  (await resumes.remove(USER, c.req.param("id")))
    ? c.json(await resumes.list(USER))
    : c.json({ error: "resume not found" }, 404),
);
