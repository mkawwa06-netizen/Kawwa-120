import TeamManager from "@/components/TeamManager";
import { PLAN_USER_LIMIT, effectivePlan, listInvites, listMembers } from "@/lib/accounts";
import { ROLE_HELP, ROLE_LABEL, Role } from "@/lib/roles";
import { requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function Team() {
  const s = await requireSession();
  const members = listMembers(s.org.id);
  const invites = listInvites(s.org.id);
  return (
    <>
      <h1>Team</h1>
      <p className="lead">Hier verwaltest du, wer in {s.org.name} Zugriff auf AdHub hat.</p>
      <TeamManager members={members} invites={invites} meId={s.user.id} isOwner={s.role === "owner"} limit={PLAN_USER_LIMIT[effectivePlan(s.org)]} used={members.length + invites.length} />
      <section className="card" style={{ marginTop: 16 }}>
        <h2>Was die Rollen dürfen</h2>
        <dl style={{ margin: 0, display: "grid", gap: 10 }}>
          {(Object.keys(ROLE_LABEL) as Role[]).map((r) => <div key={r}><dt style={{ fontWeight: 600 }}>{ROLE_LABEL[r]}</dt><dd style={{ margin: 0, color: "var(--muted)" }}>{ROLE_HELP[r]}</dd></div>)}
        </dl>
      </section>
    </>
  );
}
