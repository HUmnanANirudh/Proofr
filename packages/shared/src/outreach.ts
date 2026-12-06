import { z } from "zod";

export const STATUSES = ["drafted", "sent", "replied", "meeting", "closed", "no_reply"] as const;
export const StatusSchema = z.enum(STATUSES);
export type Status = z.infer<typeof StatusSchema>;

export const SendRequestSchema = z.object({ draftId: z.number().int() });
export const SendResultSchema = z.object({
  status: z.literal("sent"),
  deliveredTo: z.string(),
  safeMode: z.boolean(),
  previewUrl: z.string().optional(),
});
export type SendResult = z.infer<typeof SendResultSchema>;

export const BoardCardSchema = z.object({
  personId: z.number(),
  name: z.string(),
  company: z.string(),
  status: StatusSchema,
  note: z.string().nullable(),
  followUpAt: z.string().nullable(),
});
export type BoardCard = z.infer<typeof BoardCardSchema>;
export const BoardSchema = z.record(StatusSchema, z.array(BoardCardSchema));

export const PatchSchema = z.object({
  status: StatusSchema.optional(),
  note: z.string().nullable().optional(),
  followUpAt: z.string().nullable().optional(),
});
