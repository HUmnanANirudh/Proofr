import { z } from "zod";

export const ToneSchema = z.enum(["warm", "direct", "brief"]);
export type Tone = z.infer<typeof ToneSchema>;

export const DraftSchema = z.object({
  id: z.number(),
  personId: z.number(),
  subject: z.string(),
  body: z.string(),
  factsUsed: z.array(z.string()),
  tone: z.string().nullable(),
  edited: z.boolean(),
  resumeId: z.string().nullable(),
});
export type Draft = z.infer<typeof DraftSchema>;

export const DraftRequestSchema = z.object({
  personId: z.number().int(),
  tone: ToneSchema.default("warm"),
});
export const BatchRequestSchema = z.object({
  personIds: z.array(z.number().int()).min(1).max(20),
  tone: ToneSchema.default("warm"),
});
export const UpdateDraftSchema = z.object({
  subject: z.string().min(1),
  body: z.string().min(1),
  resumeId: z.string().nullable().optional(), // omitted = leave as is
});

export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
