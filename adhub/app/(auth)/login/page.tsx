import Link from "next/link";

export default function Login({ searchParams }: { searchParams: { error?: string } }) {
  if (searchParams.error === "config")
    return <div className="card"><p style={{ color: "#dc2626", margin: 0 }}>AdHub ist noch nicht eingerichtet: <code>ADHUB_SESSION_SECRET</code> fehlt. Bitte melde dich bei der Person, die AdHub betreut.</p></div>;
  return (
    <form className="card authform" method="post" action="/api/auth/login">
      <h1>Anmelden</h1>
      <label className="field">E-Mail<input type="email" name="email" autoComplete="email" required autoFocus /></label>
      <label className="field">Passwort<input type="password" name="password" autoComplete="current-password" required /></label>
      {searchParams.error && <p role="alert" style={{ color: "#dc2626", margin: 0 }}>E-Mail oder Passwort stimmt nicht.</p>}
      <button className="primary">Anmelden</button>
      <p className="small" style={{ margin: 0 }}>Noch kein Konto? <Link href="/registrieren">Jetzt registrieren</Link></p>
    </form>
  );
}
