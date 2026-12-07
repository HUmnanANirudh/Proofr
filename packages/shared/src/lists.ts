import { z } from "zod";
import { PersonListItemSchema } from "./people";

export const ExploreQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  sector: z.string().optional(),
  stage: z.string().optional(),
  city: z.string().optional(),
  hiring: z.enum(["true"]).optional(),
  page: z.coerce.number().int().min(0).default(0),
});
export type ExploreQuery = z.infer<typeof ExploreQuerySchema>;
export const EXPLORE_PAGE_SIZE = 30;

/** Browsing shows the email status only. The address appears once someone is on one of your lists. */
export const ExploreResultSchema = z.object({
  items: z.array(PersonListItemSchema),
  total: z.number(),
  facets: z.object({
    sectors: z.array(z.string()),
    stages: z.array(z.string()),
    cities: z.array(z.string()),
  }),
});
export type ExploreResult = z.infer<typeof ExploreResultSchema>;

export const ListSchema = z.object({ id: z.number(), name: z.string(), count: z.number() });
export type List = z.infer<typeof ListSchema>;
export const NewListSchema = z.object({ name: z.string().trim().min(1).max(60) });
export const MembersSchema = z.object({ personIds: z.array(z.number().int()).min(1).max(100) });

export const ListDetailSchema = z.object({
  id: z.number(),
  name: z.string(),
  members: z.array(PersonListItemSchema.extend({ address: z.string().nullable() })),
});
export type ListDetail = z.infer<typeof ListDetailSchema>;
