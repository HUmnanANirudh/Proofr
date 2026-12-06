import { z } from "zod";

export const HealthSchema = z.object({
  ok: z.literal(true),
  service: z.string(),
});
export type Health = z.infer<typeof HealthSchema>;
