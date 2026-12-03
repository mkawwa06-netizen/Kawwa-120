import { randomBytes, randomUUID } from "crypto";
import { db } from "./db";
import { DUMMY_HASH, hashPassword, verifyPassword } from "./password";
import { Role } from "./roles";
import { seedDemo } from "./store";

export type Plan = "starter" | "business" | "enterprise";
export interface User { id: string; email: string; name: string }
export interface Org { id: string; name: string; plan: Plan; trialUntil: string | null }
export interface Member extends User { role: Role }
export interface Invite { token: string; email: string; role: Role; expiresAt: string; orgName?: string }

export class AccountError extends Error {
  constructor(public code: string, message: string) { super(message); }
}

export const PLAN_USER_LIMIT: Record<Plan, number> = { starter: 1, business: 5, enterprise: Infinity };
export const PLAN_LABEL: Record<Plan, string> = { starter: "Starter", business: "Business", enterprise: "Enterprise" };
/** Testzeiträume aus dem Willkommensangebot der Webseite. */
export const OFFER_TRIAL_DAYS: Record<string, number> = { privat: 14, firma: 60 };

const now = () => new Date().toISOString();
const normEmail = (e: string) => e.trim().toLowerCase();
const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 200;

export const trialActive = (o: Org) => !!o.trialUntil && new Date(o.trialUntil) > new Date();
/** Während eines Tests gelten die Business-Funktionen. */
export const effectivePlan = (o: Org): Plan => (trialActive(o) && o.plan === "starter" ? "business" : o.plan);

function orgFrom(r: { id: string; name: string; plan: Plan; trial_until: string | null }): Org {
  return { id: r.id, name: r.name, plan: r.plan, trialUntil: r.trial_until };
}

function createUser(input: { email: string; name: string; password: string }): User {
  const email = normEmail(input.email);
  if (!validEmail(email)) throw new AccountError("invalid_email", "Bitte gib eine gültige E-Mail-Adresse an.");
  if (input.password.length < 8) throw new AccountError("weak_password", "Das Passwort braucht mindestens 8 Zeichen.");
  const name = input.name.trim().slice(0, 100);
  if (!name) throw new AccountError("invalid_name", "Bitte gib deinen Namen an.");
  if (db().prepare("SELECT 1 FROM users WHERE email = ?").get(email)) throw new AccountError("email_taken", "Zu dieser E-Mail-Adresse gibt es schon ein Konto. Bitte melde dich an.");
  const id = randomUUID();
  db().prepare("INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)").run(id, email, name, hashPassword(input.password), now());
  return { id, email, name };
}

/** Neues Konto samt Firma. Wer sich registriert, wird Inhaber. */
export function registerAccount(input: { email: string; name: string; password: string; orgName: string; offer?: string }) {
  const orgName = input.orgName.trim().slice(0, 100);
  if (!orgName) throw new AccountError("invalid_org", "Bitte gib den Namen deiner Firma oder deinen Namen an.");
  return db().transaction(() => {
    const user = createUser(input);
    const orgId = randomUUID();
    const days = OFFER_TRIAL_DAYS[input.offer ?? ""];
    const trial = days ? new Date(Date.now() + days * 864e5).toISOString() : null;
    db().prepare("INSERT INTO orgs (id, name, plan, trial_until, created_at) VALUES (?, ?, 'starter', ?, ?)").run(orgId, orgName, trial, now());
    db().prepare("INSERT INTO memberships (user_id, org_id, role, created_at) VALUES (?, ?, 'owner', ?)").run(user.id, orgId, now());
    seedDemo(orgId);
    return { user, orgId };
  })();
}

export function authenticate(email: string, password: string): User | null {
  const row = db().prepare("SELECT id, email, name, password_hash FROM users WHERE email = ?").get(normEmail(email)) as (User & { password_hash: string }) | undefined;
  const ok = verifyPassword(password, row?.password_hash ?? DUMMY_HASH);
  return row && ok ? { id: row.id, email: row.email, name: row.name } : null;
}

export function membershipsOf(userId: string): { org: Org; role: Role }[] {
  const rows = db().prepare(
    "SELECT o.id, o.name, o.plan, o.trial_until, m.role FROM memberships m JOIN orgs o ON o.id = m.org_id WHERE m.user_id = ? ORDER BY m.created_at"
  ).all(userId) as { id: string; name: string; plan: Plan; trial_until: string | null; role: Role }[];
  return rows.map((r) => ({ org: orgFrom(r), role: r.role }));
}

export function getContext(userId: string, orgId: string): { user: User; org: Org; role: Role } | null {
  const row = db().prepare(
    `SELECT u.id uid, u.email, u.name, o.id oid, o.name oname, o.plan, o.trial_until, m.role
     FROM memberships m JOIN users u ON u.id = m.user_id JOIN orgs o ON o.id = m.org_id WHERE m.user_id = ? AND m.org_id = ?`
  ).get(userId, orgId) as { uid: string; email: string; name: string; oid: string; oname: string; plan: Plan; trial_until: string | null; role: Role } | undefined;
  if (!row) return null;
  return { user: { id: row.uid, email: row.email, name: row.name }, org: orgFrom({ id: row.oid, name: row.oname, plan: row.plan, trial_until: row.trial_until }), role: row.role };
}

export function listMembers(orgId: string): Member[] {
  return db().prepare(
    "SELECT u.id, u.email, u.name, m.role FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.org_id = ? ORDER BY m.created_at"
  ).all(orgId) as Member[];
}

export function listInvites(orgId: string): Invite[] {
  return (db().prepare("SELECT token, email, role, expires_at FROM invites WHERE org_id = ? AND expires_at > ? ORDER BY created_at DESC").all(orgId, now()) as
    { token: string; email: string; role: Role; expires_at: string }[]).map((r) => ({ token: r.token, email: r.email, role: r.role, expiresAt: r.expires_at }));
}

const ownerCount = (orgId: string) => (db().prepare("SELECT COUNT(*) c FROM memberships WHERE org_id = ? AND role = 'owner'").get(orgId) as { c: number }).c;

export function createInvite(org: Org, invitedBy: string, emailRaw: string, role: Role): Invite {
  const email = normEmail(emailRaw);
  if (!validEmail(email)) throw new AccountError("invalid_email", "Bitte gib eine gültige E-Mail-Adresse an.");
  if (role === "owner") throw new AccountError("invalid_role", "Neue Inhaber kannst du nach dem Beitritt ernennen.");
  const already = db().prepare("SELECT 1 FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.org_id = ? AND u.email = ?").get(org.id, email);
  if (already) throw new AccountError("already_member", "Diese Person ist schon im Team.");
  return db().transaction(() => {
    db().prepare("DELETE FROM invites WHERE org_id = ? AND email = ?").run(org.id, email); // alte Einladung ersetzen
    const limit = PLAN_USER_LIMIT[effectivePlan(org)];
    const used = listMembers(org.id).length + listInvites(org.id).length;
    if (used >= limit)
      throw new AccountError("limit", `Dein Paket erlaubt bis zu ${limit} ${limit === 1 ? "Nutzer" : "Nutzer"}. Für mehr Platz melde dich bei uns.`);
    const token = randomBytes(24).toString("base64url");
    const expiresAt = new Date(Date.now() + 7 * 864e5).toISOString();
    db().prepare("INSERT INTO invites (token, org_id, email, role, invited_by, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(token, org.id, email, role, invitedBy, expiresAt, now());
    return { token, email, role, expiresAt };
  })();
}

export function getInvite(token: string): (Invite & { orgName: string; orgId: string; userExists: boolean }) | null {
  const r = db().prepare("SELECT i.token, i.email, i.role, i.expires_at, i.org_id, o.name FROM invites i JOIN orgs o ON o.id = i.org_id WHERE i.token = ? AND i.expires_at > ?").get(token, now()) as
    { token: string; email: string; role: Role; expires_at: string; org_id: string; name: string } | undefined;
  if (!r) return null;
  const userExists = !!db().prepare("SELECT 1 FROM users WHERE email = ?").get(r.email);
  return { token: r.token, email: r.email, role: r.role, expiresAt: r.expires_at, orgName: r.name, orgId: r.org_id, userExists };
}

export function acceptInvite(token: string, input: { name?: string; password: string }) {
  const inv = getInvite(token);
  if (!inv) throw new AccountError("invalid_invite", "Diese Einladung ist abgelaufen oder wurde schon benutzt.");
  return db().transaction(() => {
    let user: User;
    if (inv.userExists) {
      const u = authenticate(inv.email, input.password);
      if (!u) throw new AccountError("wrong_password", "Das Passwort stimmt nicht.");
      user = u;
    } else {
      user = createUser({ email: inv.email, name: input.name ?? "", password: input.password });
    }
    db().prepare("INSERT OR IGNORE INTO memberships (user_id, org_id, role, created_at) VALUES (?, ?, ?, ?)").run(user.id, inv.orgId, inv.role, now());
    db().prepare("DELETE FROM invites WHERE token = ?").run(token);
    return { user, orgId: inv.orgId };
  })();
}

export function deleteInvite(orgId: string, token: string) {
  db().prepare("DELETE FROM invites WHERE org_id = ? AND token = ?").run(orgId, token);
}

export function setRole(orgId: string, userId: string, role: Role) {
  const cur = db().prepare("SELECT role FROM memberships WHERE org_id = ? AND user_id = ?").get(orgId, userId) as { role: Role } | undefined;
  if (!cur) throw new AccountError("not_found", "Diese Person gehört nicht zum Team.");
  if (cur.role === "owner" && role !== "owner" && ownerCount(orgId) <= 1)
    throw new AccountError("last_owner", "Es muss mindestens einen Inhaber geben. Ernenne zuerst jemand anderen zum Inhaber.");
  db().prepare("UPDATE memberships SET role = ? WHERE org_id = ? AND user_id = ?").run(role, orgId, userId);
}

export function removeMember(orgId: string, userId: string) {
  const cur = db().prepare("SELECT role FROM memberships WHERE org_id = ? AND user_id = ?").get(orgId, userId) as { role: Role } | undefined;
  if (!cur) throw new AccountError("not_found", "Diese Person gehört nicht zum Team.");
  if (cur.role === "owner" && ownerCount(orgId) <= 1)
    throw new AccountError("last_owner", "Der letzte Inhaber kann nicht entfernt werden. Ernenne zuerst jemand anderen zum Inhaber.");
  db().prepare("DELETE FROM memberships WHERE org_id = ? AND user_id = ?").run(orgId, userId);
}
