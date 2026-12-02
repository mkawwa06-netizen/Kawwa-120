export default function Login({ searchParams }: { searchParams: { error?: string } }) {
  return (
    <div className="login">
      <form className="card" method="post" action="/api/auth/login">
        <div className="logo">◆ AdHub</div>
        {searchParams.error === "config" ? (
          <p style={{ color: "#dc2626" }}>ADHUB_PASSWORD ist nicht gesetzt. Bitte in der Umgebung konfigurieren.</p>
        ) : (
          <>
            <input type="password" name="password" placeholder="Passwort" autoFocus required style={{ width: "100%", marginBottom: 12 }} />
            {searchParams.error && <p style={{ color: "#dc2626", marginTop: 0 }}>Falsches Passwort.</p>}
            <button className="primary" style={{ width: "100%" }}>Anmelden</button>
          </>
        )}
      </form>
    </div>
  );
}
