import { currentUser, getDb, userProfile, userScope } from "@proofr/db";
import { createService, parseBody, ExtractRequestSchema, UserProfileSchema } from "@proofr/shared";
import { createResumes } from "@proofr/storage";
import { eq } from "drizzle-orm";
import { extractText, getDocumentProxy } from "unpdf";
import { extractProfile } from "./extract";

const MAX_PDF = 5 * 1024 * 1024;
const resumes = createResumes();

export const app = createService("profile");
app.use("*", userScope);

app.post("/profile/parse", async (c) => {
  const file = (await c.req.parseBody())["file"];
  if (!(file instanceof File)) return c.json({ error: "file is required" }, 400);
  if (file.size > MAX_PDF) return c.json({ error: "PDF must be under 5 MB" }, 413);
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const pdf = await getDocumentProxy(bytes.slice()); // pdf.js takes ownership of its buffer
    const { text } = await extractText(pdf, { mergePages: true });
    await resumes.add(currentUser(), file.name.replace(/\.pdf$/i, ""), bytes); // the CV also joins the library
    return c.json({ text });
  } catch {
    return c.json({ error: "Could not read this PDF" }, 422);
  }
});

app.post("/profile/extract", async (c) => {
  const body = await parseBody(c, ExtractRequestSchema);
  if (!body.success) return c.json({ error: "invalid request" }, 400);
  return c.json(extractProfile(body.data));
});

app.get("/profile", async (c) => {
  const [row] = await getDb()
    .select()
    .from(userProfile)
    .where(eq(userProfile.userId, currentUser()));
  return row ? c.json(UserProfileSchema.parse(row.data)) : c.json({ error: "no profile yet" }, 404);
});

app.put("/profile", async (c) => {
  const body = await parseBody(c, UserProfileSchema);
  if (!body.success) return c.json({ error: "invalid profile" }, 400);
  const userId = currentUser();
  await getDb()
    .insert(userProfile)
    .values({ userId, data: body.data })
    .onConflictDoUpdate({
      target: userProfile.userId,
      set: { data: body.data, updatedAt: new Date() },
    });
  return c.json(body.data);
});

app.get("/resumes", async (c) => c.json(await resumes.list(currentUser())));

app.post("/resumes", async (c) => {
  const form = await c.req.parseBody();
  const file = form["file"];
  if (!(file instanceof File)) return c.json({ error: "file is required" }, 400);
  if (file.size > MAX_PDF) return c.json({ error: "PDF must be under 5 MB" }, 413);
  const label = typeof form["label"] === "string" ? form["label"] : file.name;
  try {
    return c.json(
      await resumes.add(currentUser(), label, new Uint8Array(await file.arrayBuffer())),
      201,
    );
  } catch (e) {
    return c.json({ error: (e as Error).message }, 422);
  }
});

app.put("/resumes/:id/default", async (c) =>
  (await resumes.setDefault(currentUser(), c.req.param("id")))
    ? c.json(await resumes.list(currentUser()))
    : c.json({ error: "resume not found" }, 404),
);

app.delete("/resumes/:id", async (c) =>
  (await resumes.remove(currentUser(), c.req.param("id")))
    ? c.json(await resumes.list(currentUser()))
    : c.json({ error: "resume not found" }, 404),
);
