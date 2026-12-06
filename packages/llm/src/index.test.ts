import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { json, LlmUnavailable } from "./index";

afterEach(() => {
  delete process.env.LLM_PROVIDER;
  delete process.env.GROQ_API_KEY;
});

describe("llm", () => {
  it("template provider is unavailable", async () => {
    process.env.LLM_PROVIDER = "template";
    await expect(json("x", z.object({}))).rejects.toBeInstanceOf(LlmUnavailable);
  });
  it("groq without a key is unavailable, not a crash", async () => {
    process.env.LLM_PROVIDER = "groq";
    await expect(json("x", z.object({}))).rejects.toBeInstanceOf(LlmUnavailable);
  });
});
