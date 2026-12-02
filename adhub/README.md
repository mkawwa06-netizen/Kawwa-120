# AdHub – Zentrale für Ads

Next.js + TypeScript. Dashboard, Kampagnenverwaltung (anlegen, pausieren, löschen) und Plattform-Übersicht.
Daten liegen als Demo in `data/store.json` (wird beim ersten Start angelegt).

```bash
npm install && npm run dev
```
Nächste Schritte: echte API-Anbindungen (Google/Meta/TikTok), Login, Datenbank, Reporting.

## Google Ads anbinden
1. `cp .env.example .env.local` und Werte eintragen (OAuth-Client, Developer-Token, Kunden-ID).
2. In der Google Cloud Console `<APP_URL>/api/google/callback` als Redirect-URI eintragen.
3. App starten → *Plattformen* → „Mit Google verbinden“ → „Jetzt synchronisieren“.

Der Sync ersetzt alle Google-Kampagnen (auch die Demodaten) durch die echten, inkl. Kosten, Impressionen, Klicks, Conversions. Budget ist bei Google das Tagesbudget.
