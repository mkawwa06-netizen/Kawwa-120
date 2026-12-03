import Link from "next/link";
import { getInvite } from "@/lib/accounts";
import { ROLE_LABEL } from "@/lib/roles";

export default function Einladung({ params, searchParams }: { params: { token: string }; searchParams: { error?: string } }) {
  const inv = getInvite(params.token);
  if (!inv)
    return <div className="card"><h1>Einladung nicht gültig</h1><p>Diese Einladung ist abgelaufen oder wurde schon benutzt. Bitte frage nach einem neuen Link.</p><Link href="/login">Zur Anmeldung</Link></div>;
  return (
    <form className="card authform" method="post" action="/api/auth/accept">
      <h1>Einladung zu {inv.orgName}</h1>
      <p style={{ margin: 0 }}>Du wurdest als <b>{ROLE_LABEL[inv.role]}</b> eingeladen. Deine E-Mail-Adresse: <b>{inv.email}</b></p>
      <input type="hidden" name="token" value={params.token} />
      {!inv.userExists && <label className="field">Dein Name<input name="name" autoComplete="name" required autoFocus /></label>}
      <label className="field">{inv.userExists ? "Dein Passwort (du hast schon ein Konto)" : "Passwort wählen (mindestens 8 Zeichen)"}
        <input type="password" name="password" minLength={inv.userExists ? undefined : 8} autoComplete={inv.userExists ? "current-password" : "new-password"} required autoFocus={inv.userExists} />
      </label>
      {searchParams.error && <p role="alert" style={{ color: "#dc2626", margin: 0 }}>{searchParams.error}</p>}
      <button className="primary">{inv.userExists ? "Beitreten" : "Konto erstellen und beitreten"}</button>
    </form>
  );
}
