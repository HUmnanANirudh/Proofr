import { z } from "zod";

export const EmailStatusSchema = z.enum(["valid", "catch_all", "invalid", "unknown"]);

export const PersonListItemSchema = z.object({
  id: z.number(),
  name: z.string(),
  title: z.string().nullable(),
  location: z.string().nullable(),
  education: z.array(
    z.object({ school: z.string(), degree: z.string().optional(), year: z.number().optional() }),
  ),
  pastCompanies: z.array(z.object({ name: z.string(), role: z.string().optional() })),
  company: z.object({
    id: z.number(),
    name: z.string(),
    sector: z.string().nullable(),
    stage: z.string().nullable(),
    city: z.string().nullable(),
    isHiring: z.boolean(),
    oneLiner: z.string().nullable(),
  }),
  email: z.object({ status: EmailStatusSchema, confidence: z.number() }).nullable(),
});
export type PersonListItem = z.infer<typeof PersonListItemSchema>;

export const PersonDetailSchema = PersonListItemSchema.extend({
  bio: z.string().nullable(),
  linkedinUrl: z.string().nullable(),
  sourceUrls: z.array(z.string()),
  company: PersonListItemSchema.shape.company.extend({
    website: z.string().nullable(),
    teamSize: z.number().nullable(),
    sourceUrl: z.string(),
  }),
  email: z
    .object({ address: z.string(), status: EmailStatusSchema, confidence: z.number() })
    .nullable(),
});
export type PersonDetail = z.infer<typeof PersonDetailSchema>;

const ReasonSchema = z.object({ kind: z.string(), label: z.string(), weight: z.number() });

export const RankRequestSchema = z.object({
  filters: z
    .object({
      sector: z.string().optional(),
      stage: z.string().optional(),
      city: z.string().optional(),
      hiringOnly: z.boolean().optional(),
    })
    .default({}),
  limit: z.number().int().positive().max(500).default(200),
});
export type RankRequest = z.infer<typeof RankRequestSchema>;

export const RankedPersonSchema = PersonListItemSchema.extend({
  score: z.number().min(0).max(100),
  reasons: z.array(ReasonSchema),
});
export type RankedPerson = z.infer<typeof RankedPersonSchema>;
