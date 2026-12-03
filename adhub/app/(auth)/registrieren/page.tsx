import Link from "next/link";
import { OFFER_TRIAL_DAYS } from "@/lib/accounts";

export default function Registrieren({ searchParams }: { searchParams: { error?: string; angebot?: string } }) {
  const offer = searchParams.angebot && OFFER_TRIAL_DAYS[searchParams.angebot] ? searchParams.angebot : "";
  return (
    <form className="card authform" method="post" action="/api/auth/register">
      <h1>Konto erstellen</h1>
      {offer && (
        <div className="notice info" style={{ margin: 0 }}>
          <b>Willkommensangebot:</b> {OFFER_TRIAL_DAYS[offer]} Tage Business kostenlos testen. Danach läuft dein Konto im kostenlosen Starter weiter. Es entsteht keine automatische Verlängerung.
        </div>
      )}
      <input type="hidden" name="offer" value={offer} />
      <label className="field">Dein Name<input name="name" autoComplete="name" required autoFocus /></label>
      <label className="field">Firma oder dein Name als Absender<input name="org" autoComplete="organization" required /></label>
      <label className="field">E-Mail<input type="email" name="email" autoComplete="email" required /></label>
      <label className="field">Passwort (mindestens 8 Zeichen)<input type="password" name="password" autoComplete="new-password" minLength={8} required /></label>
      {searchParams.error && <p role="alert" style={{ color: "#dc2626", margin: 0 }}>{searchParams.error}</p>}
      <button className="primary">Konto erstellen</button>
      <p className="small" style={{ margin: 0 }}>Du wirst Inhaber deiner Firma und kannst danach Kolleginnen und Kollegen einladen. Du hast schon ein Konto? <Link href="/login">Anmelden</Link></p>
    </form>
  );
}
