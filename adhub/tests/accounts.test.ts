import { mkdtempSync } from "fs";
import { tmpdir } from "os";
import path from "path";
import { beforeAll, describe, expect, it } from "vitest";
import { can } from "../lib/roles";

let A: typeof import("../lib/accounts");
beforeAll(async () => {
  process.chdir(mkdtempSync(path.join(tmpdir(), "adhub-acc-")));
  A = await import("../lib/accounts");
});

const reg = (email: string, extra: object = {}) => A.registerAccount({ email, name: "Anna", password: "passwort123", orgName: "Muster GmbH", ...extra });
const err = (fn: () => unknown) => { try { fn(); } catch (e) { return (e as { code?: string }).code; } return null; };

describe("Registrierung und Anmeldung", () => {
  it("legt Person, Firma und Inhaber-Rolle an", () => {
    const { user, orgId } = reg("anna@muster.de");
    const ctx = A.getContext(user.id, orgId)!;
    expect(ctx.role).toBe("owner");
    expect(ctx.org.name).toBe("Muster GmbH");
    expect(ctx.org.plan).toBe("starter");
  });
  it("prüft Eingaben", () => {
    expect(err(() => reg("kaputt"))).toBe("invalid_email");
    expect(err(() => A.registerAccount({ email: "x@y.de", name: "X", password: "kurz", orgName: "F" }))).toBe("weak_password");
    expect(err(() => A.registerAccount({ email: "x2@y.de", name: " ", password: "passwort123", orgName: "F" }))).toBe("invalid_name");
    expect(err(() => A.registerAccount({ email: "x3@y.de", name: "X", password: "passwort123", orgName: " " }))).toBe("invalid_org");
  });
  it("lehnt doppelte E-Mail ab, auch bei anderer Schreibweise", () => {
    reg("doppelt@muster.de");
    expect(err(() => reg("DOPPELT@muster.de "))).toBe("email_taken");
  });
  it("Anmeldung funktioniert nur mit dem richtigen Passwort", () => {
    reg("login@muster.de");
    expect(A.authenticate("LOGIN@muster.de", "passwort123")?.email).toBe("login@muster.de");
    expect(A.authenticate("login@muster.de", "falsch")).toBeNull();
    expect(A.authenticate("unbekannt@muster.de", "passwort123")).toBeNull();
  });
  it("Willkommensangebot startet den Business-Test", () => {
    const privat = A.getContext(reg("p@muster.de", { offer: "privat" }).user.id, A.membershipsOf(reg("p2@muster.de").user.id)[0].org.id);
    expect(privat).toBeNull(); // fremde Firma → kein Zugriff
    const a = reg("t1@muster.de", { offer: "privat" }), b = reg("t2@muster.de", { offer: "firma" }), c = reg("t3@muster.de");
    const days = (id: string, o: string) => { const org = A.getContext(id, o)!.org; return org.trialUntil ? Math.round((new Date(org.trialUntil).getTime() - Date.now()) / 864e5) : 0; };
    expect(days(a.user.id, a.orgId)).toBe(14);
    expect(days(b.user.id, b.orgId)).toBe(60);
    expect(days(c.user.id, c.orgId)).toBe(0);
    expect(A.effectivePlan(A.getContext(a.user.id, a.orgId)!.org)).toBe("business");
    expect(A.effectivePlan(A.getContext(c.user.id, c.orgId)!.org)).toBe("starter");
  });
});

describe("Team und Einladungen", () => {
  it("Einladen, Beitreten mit neuem Konto, Rolle zuweisen", () => {
    const { user, orgId } = reg("chef@team.de", { offer: "firma" });
    const org = A.getContext(user.id, orgId)!.org;
    const inv = A.createInvite(org, user.id, "Neu@Team.de", "viewer");
    expect(A.getInvite(inv.token)?.userExists).toBe(false);
    const joined = A.acceptInvite(inv.token, { name: "Nina", password: "passwort123" });
    expect(A.getContext(joined.user.id, orgId)?.role).toBe("viewer");
    expect(A.getInvite(inv.token)).toBeNull(); // einmal benutzbar
    expect(A.listMembers(orgId)).toHaveLength(2);
  });
  it("Bestehendes Konto tritt mit seinem Passwort bei und hat dann zwei Firmen", () => {
    const x = reg("x@zwei.de"), y = reg("y@zwei.de", { offer: "firma" });
    const inv = A.createInvite(A.getContext(y.user.id, y.orgId)!.org, y.user.id, "x@zwei.de", "member");
    expect(A.getInvite(inv.token)?.userExists).toBe(true);
    expect(err(() => A.acceptInvite(inv.token, { password: "falsch" }))).toBe("wrong_password");
    A.acceptInvite(inv.token, { password: "passwort123" });
    expect(A.membershipsOf(x.user.id)).toHaveLength(2);
  });
  it("Paketgrenzen: Starter nur 1 Nutzer, Business bis 5", () => {
    const s = reg("s@limit.de");
    expect(err(() => A.createInvite(A.getContext(s.user.id, s.orgId)!.org, s.user.id, "a@limit.de", "member"))).toBe("limit");
    const b = reg("b@limit.de", { offer: "firma" });
    const org = A.getContext(b.user.id, b.orgId)!.org;
    for (let i = 0; i < 4; i++) A.createInvite(org, b.user.id, `m${i}@limit.de`, "member");
    expect(err(() => A.createInvite(org, b.user.id, "zuviel@limit.de", "member"))).toBe("limit");
  });
  it("Neue Einladung an dieselbe Adresse ersetzt die alte", () => {
    const b = reg("c@ersetzt.de", { offer: "firma" });
    const org = A.getContext(b.user.id, b.orgId)!.org;
    const first = A.createInvite(org, b.user.id, "n@ersetzt.de", "member");
    const second = A.createInvite(org, b.user.id, "n@ersetzt.de", "viewer");
    expect(A.getInvite(first.token)).toBeNull();
    expect(A.listInvites(b.orgId)).toHaveLength(1);
    expect(second.role).toBe("viewer");
  });
  it("Schon Mitglieder und Inhaber-Einladungen werden abgelehnt", () => {
    const b = reg("c@abgelehnt.de", { offer: "firma" });
    const org = A.getContext(b.user.id, b.orgId)!.org;
    expect(err(() => A.createInvite(org, b.user.id, "c@abgelehnt.de", "member"))).toBe("already_member");
    expect(err(() => A.createInvite(org, b.user.id, "o@abgelehnt.de", "owner"))).toBe("invalid_role");
  });
  it("Der letzte Inhaber kann weder abgestuft noch entfernt werden", () => {
    const b = reg("c@inhaber.de", { offer: "firma" });
    const org = A.getContext(b.user.id, b.orgId)!.org;
    expect(err(() => A.setRole(org.id, b.user.id, "member"))).toBe("last_owner");
    expect(err(() => A.removeMember(org.id, b.user.id))).toBe("last_owner");
    const inv = A.createInvite(org, b.user.id, "zweiter@inhaber.de", "member");
    const second = A.acceptInvite(inv.token, { name: "Zwei", password: "passwort123" }).user;
    A.setRole(org.id, second.id, "owner");
    A.setRole(org.id, b.user.id, "member"); // jetzt erlaubt
    A.removeMember(org.id, b.user.id);
    expect(A.listMembers(org.id).map((m) => m.id)).toEqual([second.id]);
  });
  it("Abgelaufene Einladungen gelten nicht", async () => {
    const b = reg("c@abgelaufen.de", { offer: "firma" });
    const inv = A.createInvite(A.getContext(b.user.id, b.orgId)!.org, b.user.id, "alt@abgelaufen.de", "member");
    (await import("../lib/db")).db().prepare("UPDATE invites SET expires_at = ? WHERE token = ?").run("2020-01-01T00:00:00Z", inv.token);
    expect(A.getInvite(inv.token)).toBeNull();
    expect(err(() => A.acceptInvite(inv.token, { name: "X", password: "passwort123" }))).toBe("invalid_invite");
  });
});

describe("Rollen", () => {
  it("Rangfolge", () => {
    expect(can("owner", "member")).toBe(true);
    expect(can("member", "owner")).toBe(false);
    expect(can("viewer", "member")).toBe(false);
    expect(can("viewer", "viewer")).toBe(true);
  });
});
