import { userProfile } from "@coldmail/db";
import {
  RankRequestSchema,
  scoreCandidate,
  UserProfileSchema,
  type RankedPerson,
  type RankRequest,
} from "@coldmail/shared";
import { getDb } from "./db";
import { listPeople } from "./people";

export async function rank(req: RankRequest): Promise<RankedPerson[]> {
  const [[row], all] = await Promise.all([
    getDb().select().from(userProfile).limit(1),
    listPeople(),
  ]);
  const profile = UserProfileSchema.parse(row?.data ?? {}); // no profile yet: only company/title signals score
  const { filters, limit } = RankRequestSchema.parse(req);
  return all
    .filter(
      (p) =>
        (!filters.sector || p.company.sector === filters.sector) &&
        (!filters.stage || p.company.stage === filters.stage) &&
        (!filters.city || p.company.city === filters.city) &&
        (!filters.hiringOnly || p.company.isHiring),
    )
    .map((p) => ({ ...p, ...scoreCandidate(profile, p) }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, limit);
}
