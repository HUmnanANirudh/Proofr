import { z } from "zod";

export const ResumeSchema = z.object({
  id: z.string(),
  label: z.string(),
  isDefault: z.boolean(),
  uploadedAt: z.string(),
  sha256: z.string(),
});
export type Resume = z.infer<typeof ResumeSchema>;

/** A draft's resume choice: null = the default resume, "none" = no attachment, else a resume id. */
export const ResumeChoiceSchema = z.string().nullable();
