import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE, verify } from "./session";

export async function getSession() {
  return verify((await cookies()).get(COOKIE)?.value);
}

/** The signed-in account for a server page or data call; otherwise to the login page. */
export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}
