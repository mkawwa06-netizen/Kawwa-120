import Link from "next/link";
import { TERMS } from "@/lib/plain";

const FAQ: [string, string][] = [
  ["Was macht AdHub?", "AdHub sammelt die Zahlen aus deinen Werbekonten (Google, Meta, TikTok) an einem Ort. So siehst du auf einen Blick, wie viel du ausgibst und was dabei herauskommt."],
  ["Kann AdHub meine Anzeigen verändern?", "Nein. AdHub liest nur Zahlen. Anzeigen starten, pausieren oder ändern machst du weiterhin direkt bei Google, Meta oder TikTok."],
  ["Woher kommen die Zahlen?", "Direkt aus deinen verbundenen Konten. AdHub aktualisiert sie automatisch. Mit „Jetzt aktualisieren“ auf der Seite „Konten verbinden“ geht es sofort."],
  ["Ich sehe Zahlen, aber habe noch nichts verbunden. Warum?", "Dann siehst du Beispieldaten zum Ausprobieren. Sobald du ein Konto verbindest, werden sie durch deine echten Daten ersetzt."],
  ["Was bedeutet der Pfeil mit der Prozentzahl?", "Das ist der Vergleich mit dem gleich langen Zeitraum davor. Beispiel: Bei „30 Tage“ vergleicht AdHub mit den 30 Tagen davor."],
  ["Was ist eine „Kampagne vormerken“?", "Eine Notiz in AdHub für etwas, das du planst. Sie erstellt keine Anzeige bei der Plattform."],
  ["Wie lade ich Kolleginnen und Kollegen ein?", "Unter „Team“ gibst du die E-Mail-Adresse ein und wählst eine Rolle. AdHub erstellt einen Link, den du der Person schickst. Nur Inhaber können einladen."],
  ["Meine Verbindung ist abgelaufen. Was tun?", "Gehe zu „Konten verbinden“ und tippe auf „Neu verbinden“. Das dauert nur einen Moment."],
];

export default function Hilfe() {
  return (
    <>
      <h1>Hilfe</h1>
      <p className="lead">So startest du in drei Schritten:</p>
      <div className="card" style={{ marginBottom: 16 }}>
        <ol className="steps">
          <li><b>Konto verbinden.</b> Gehe zu <Link href="/platforms">Konten verbinden</Link> und melde dich bei deiner Plattform an.</li>
          <li><b>Zahlen ansehen.</b> Auf der <Link href="/">Übersicht</Link> siehst du Ausgaben, Klicks und Ergebnisse. Oben wählst du den Zeitraum.</li>
          <li><b>Kampagnen prüfen.</b> Unter <Link href="/campaigns">Kampagnen</Link> siehst du, welche Anzeige wie viel bringt.</li>
        </ol>
      </div>

      <section className="card" style={{ marginBottom: 16 }}>
        <h2>Begriffe einfach erklärt</h2>
        <dl style={{ margin: 0, display: "grid", gap: 12 }}>
          {Object.values(TERMS).map((t) => (
            <div key={t.label}><dt style={{ fontWeight: 600 }}>{t.label}</dt><dd style={{ margin: 0, color: "var(--muted)" }}>{t.help}</dd></div>
          ))}
        </dl>
      </section>

      <section className="card faq">
        <h2>Häufige Fragen</h2>
        {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </section>
    </>
  );
}
