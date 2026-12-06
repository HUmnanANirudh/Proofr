import "server-only";
import { PersonDetailSchema, PersonListItemSchema, RankedPersonSchema, type PersonDetail, type PersonListItem, type RankedPerson } from "@coldmail/shared";
import { z } from "zod";
import { forward } from "./services";

async function call<T>(svc: "match", path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
  const res = await forward(svc, path.split("/").filter(Boolean), new Request(`http://internal${path}`, init));
  if (!res.ok) throw new Error(`${svc}${path} failed: ${res.status}`);
  return schema.parse(await res.json());
}

export const getPeople = (): Promise<PersonListItem[]> => call("match", "/people", z.array(PersonListItemSchema));
export const getPerson = (id: number): Promise<PersonDetail> => call("match", `/people/${id}`, PersonDetailSchema);
export const getRanked = (): Promise<RankedPerson[]> =>
  call("match", "/match/rank", z.array(RankedPersonSchema), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
