import "server-only";
import {
  BoardSchema,
  DraftSchema,
  PersonDetailSchema,
  PersonListItemSchema,
  ExploreResultSchema,
  ListDetailSchema,
  ListSchema,
  RankedPersonSchema,
  ResumeSchema,
  SendJobSchema,
  SettingsSchema,
  TemplateSchema,
  UserProfileSchema,
  type BoardCard,
  type Draft,
  type PersonDetail,
  type PersonListItem,
  type ExploreResult,
  type ListDetail,
  type List,
  type RankedPerson,
  type Resume,
  type SendJob,
  type Settings,
  type Template,
  type UserProfile,
} from "@proofr/shared";
import { redirect, unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { withParams, type Params } from "./search-params";
import { requireSession } from "./auth/current";
import { forward } from "./services";

async function call<T>(
  svc: "profile" | "match" | "compose" | "outreach",
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  const url = new URL(path, "http://internal");
  const { id } = await requireSession();
  const res = await forward(
    svc,
    url.pathname.split("/").filter(Boolean),
    new Request(url, init),
    id,
  );
  if (!res.ok) throw new Error(`${svc}${path} failed: ${res.status}`);
  return schema.parse(await res.json());
}

export const getPeople = (): Promise<PersonListItem[]> =>
  call("match", "/people", z.array(PersonListItemSchema));
export const getPerson = (id: number): Promise<PersonDetail> =>
  call("match", `/people/${id}`, PersonDetailSchema);
export const getRanked = (): Promise<RankedPerson[]> =>
  call("match", "/match/rank", z.array(RankedPersonSchema), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });

export const getDrafts = (): Promise<Draft[]> => call("compose", "/drafts", z.array(DraftSchema));

export async function getBoard(): Promise<BoardCard[]> {
  return Object.values(await call("outreach", "/outreach/board", BoardSchema)).flat();
}

export const getTemplates = (): Promise<Template[]> =>
  call("compose", "/templates", z.array(TemplateSchema));
export async function getProfile(): Promise<UserProfile> {
  try {
    return UserProfileSchema.parse(await call("profile", "/profile", z.unknown()));
  } catch (e) {
    unstable_rethrow(e); // a redirect to the login page is not "no profile yet"
    return {
      name: "",
      education: [],
      companies: [],
      skills: [],
      interests: [],
      targetRoles: [],
      sectors: [],
    }; // no profile yet is fine here
  }
}

export const getJobs = (): Promise<SendJob[]> =>
  call("outreach", "/outreach/schedule", z.array(SendJobSchema));
export const getSettings = async (): Promise<Settings> =>
  SettingsSchema.parse(await call("outreach", "/outreach/settings", z.unknown()));

export const getResumes = async (): Promise<Resume[]> =>
  z.array(ResumeSchema).parse(await call("profile", "/resumes", z.unknown()));

export const getExplore = (params: Params): Promise<ExploreResult> =>
  call("match", withParams("/explore", params), ExploreResultSchema);
export const getList = (id: number): Promise<ListDetail> =>
  call("match", `/lists/${id}`, ListDetailSchema);
export const getLists = (): Promise<List[]> => call("match", "/lists", z.array(ListSchema));

/** The steps after About you need a saved profile; without one the visitor goes back to fill it in. */
export async function requireProfile() {
  const profile = await getProfile();
  if (!profile.name.trim()) redirect("/onboarding");
  return profile;
}
