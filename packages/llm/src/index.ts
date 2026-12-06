import type { z } from "zod";

/** Thrown when no LLM is usable; callers must fall back to their template (the LLM is optional). */
export class LlmUnavailable extends Error {}

const TIMEOUT_MS = 8000;

async function post(url: string, init: RequestInit): Promise<unknown> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new LlmUnavailable(`LLM HTTP ${res.status}`);
  return res.json();
}

export async function complete(prompt: string, opts: { json?: boolean } = {}): Promise<string> {
  const provider = process.env.LLM_PROVIDER ?? "template";
  try {
    if (provider === "groq") {
      const key = process.env.GROQ_API_KEY;
      if (!key) throw new LlmUnavailable("GROQ_API_KEY not set");
      const r = (await post("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.4,
          ...(opts.json && { response_format: { type: "json_object" } }),
        }),
      })) as { choices?: { message?: { content?: string } }[] };
      return r.choices?.[0]?.message?.content ?? "";
    }
    if (provider === "ollama") {
      const r = (await post(`${process.env.OLLAMA_URL ?? "http://localhost:11434"}/api/generate`, {
        method: "POST",
        body: JSON.stringify({
          model: process.env.OLLAMA_MODEL ?? "llama3.1:8b",
          prompt,
          stream: false,
          ...(opts.json && { format: "json" }),
        }),
      })) as { response?: string };
      return r.response ?? "";
    }
  } catch (e) {
    throw e instanceof LlmUnavailable ? e : new LlmUnavailable((e as Error).message);
  }
  throw new LlmUnavailable("LLM_PROVIDER=template");
}

/** Ask for JSON and validate it with zod; any failure is LlmUnavailable so the caller falls back. */
export async function json<T>(
  prompt: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
): Promise<T> {
  const raw = await complete(prompt, { json: true });
  try {
    return schema.parse(JSON.parse(raw.replace(/^```(?:json)?|```$/gm, "").trim()));
  } catch {
    throw new LlmUnavailable("LLM returned invalid JSON");
  }
}
