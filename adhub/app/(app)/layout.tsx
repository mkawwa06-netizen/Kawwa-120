import Link from "next/link";
import type { ReactNode } from "react";
import { membershipsOf, trialActive, PLAN_LABEL, effectivePlan } from "@/lib/accounts";
import { ROLE_LABEL } from "@/lib/roles";
import { requireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const s = await requireSession();
  const orgs = membershipsOf(s.user.id);
  return (
    <div className="shell">
      <aside className="side">
        <div className="logo">◆ AdHub</div>
        <div className="who">
          <b>{s.org.name}</b>
          <span>{s.user.name} · {ROLE_LABEL[s.role]}</span>
          <span>Paket: {PLAN_LABEL[effectivePlan(s.org)]}{trialActive(s.org) ? ` (Test bis ${new Date(s.org.trialUntil!).toLocaleDateString("de-DE")})` : ""}</span>
        </div>
        {orgs.length > 1 && (
          <form method="post" action="/api/auth/switch" className="switch">
            <label>Firma wechseln
              <select name="org" defaultValue={s.org.id}>{orgs.map((o) => <option key={o.org.id} value={o.org.id}>{o.org.name}</option>)}</select>
            </label>
            <button>Wechseln</button>
          </form>
        )}
        <nav aria-label="Hauptmenü">
          <Link href="/">Übersicht</Link>
          <Link href="/campaigns">Kampagnen</Link>
          <Link href="/platforms">Konten verbinden</Link>
          <Link href="/team">Team</Link>
          <Link href="/hilfe">Hilfe</Link>
        </nav>
        <form method="post" action="/api/auth/logout"><button>Abmelden</button></form>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
