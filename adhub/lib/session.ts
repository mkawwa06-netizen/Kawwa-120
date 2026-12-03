import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { COOKIE, SESSION_MAX_AGE, createSessionToken, verifySessionToken } from "./auth";
import { Org, User, getContext, membershipsOf } from "./accounts";
import { Role, can } from "./roles";

export interface Session { user: User; org: Org; role: Role }

/** Aktuell angemeldete Person samt Firma und Rolle, oder null. Prüft die Mitgliedschaft in der Datenbank. */
export async function getSession(): Promise<Session | null> {
  const t = await verifySessionToken(cookies().get(COOKIE)?.value);
  return t ? getContext(t.userId, t.orgId) : null;
}
export async function requireSession(): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/login");
  return s;
}

/** Für API-Routen: liefert die Sitzung oder eine fertige Fehlerantwort (401/403). */
export async function guard(min: Role): Promise<{ s: Session } | { error: NextResponse }> {
  const s = await getSession();
  if (!s) return { error: NextResponse.json({ error: "Nicht angemeldet" }, { status: 401 }) };
  if (!can(s.role, min)) return { error: NextResponse.json({ error: "Dafür fehlt dir die Berechtigung." }, { status: 403 }) };
  return { s };
}

/** Setzt das Anmelde-Cookie. */
export async function startSession(res: NextResponse, userId: string, orgId: string) {
  res.cookies.set(COOKIE, await createSessionToken({ userId, orgId }), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: SESSION_MAX_AGE, path: "/",
  });
}

export async function firstOrgOf(userId: string) {
  return membershipsOf(userId)[0]?.org.id ?? null;
}
