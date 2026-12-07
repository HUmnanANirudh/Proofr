import { z } from "zod";

export const ResumeSchema = z.object({
  id: z.string(),
  label: z.string(),
  isDefault: z.boolean(),
  uploadedAt: z.string(),
  sha256: z.string(),
});
export type Resume = z.infer<typeof ResumeSchema>;
