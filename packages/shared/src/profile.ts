import { z } from "zod";

const list = z.array(z.string()).default([]);

export const UserProfileSchema = z.object({
  name: z.string().default(""),
  email: z.string().optional(),
  education: z
    .array(
      z.object({ school: z.string(), degree: z.string().optional(), year: z.number().optional() }),
    )
    .default([]),
  companies: z.array(z.object({ name: z.string(), role: z.string().optional() })).default([]),
  skills: list,
  interests: list,
  hometown: z.string().optional(),
  city: z.string().optional(),
  targetRoles: list,
  sectors: list,
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

export const ExtractRequestSchema = z.object({
  text: z.string().min(1),
  answers: z
    .object({
      hometown: z.string().optional(),
      interests: list,
      targetRoles: list,
      sectors: list,
    })
    .default({}),
});
export type ExtractRequest = z.infer<typeof ExtractRequestSchema>;

/** The seeded demo user that owns everything until real auth exists (D-018). */
export const DEMO_USER_ID = 1;
