import "server-only";
import { PersonDetailSchema, PersonListItemSchema, type PersonDetail, type PersonListItem } from "@coldmail/shared";
import { z } from "zod";
import { forward } from "./services";

async function get<T>(svc: "match", path: string, schema: z.ZodType<T>): Promise<T> {
  const res = await forward(svc, path.split("/").filter(Boolean), new Request(`http://internal${path}`));
  if (!res.ok) throw new Error(`${svc}${path} failed: ${res.status}`);
  return schema.parse(await res.json());
}

export const getPeople = (): Promise<PersonListItem[]> => get("match", "/people", z.array(PersonListItemSchema));
export const getPerson = (id: number): Promise<PersonDetail> => get("match", `/people/${id}`, PersonDetailSchema);
