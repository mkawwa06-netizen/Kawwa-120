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

## Meta Ads anbinden
1. In `.env.local` `META_APP_ID`, `META_APP_SECRET`, `META_AD_ACCOUNT_ID` setzen.
2. In der Meta-App (Facebook-Login) `<APP_URL>/api/meta/callback` als gültige OAuth-Redirect-URI eintragen; Berechtigung `ads_read`.
3. *Plattformen* → „Mit Meta verbinden“ → „Jetzt synchronisieren“.

Das Token gilt ca. 60 Tage; danach zeigt die Kachel „Erneut verbinden“. Conversions = Käufe + Leads aus den Meta-Actions.

## Zeitraum-Filter
Das Dashboard zeigt 7 / 30 / 90 Tage oder Gesamt (`/?range=30`), mit Vergleich zur gleich langen Vorperiode und Tagesverlauf der Ausgaben. Grundlage sind Tageswerte der letzten 90 Tage pro Kampagne (`daily`), die beide Syncs mitholen. „Gesamt“ nutzt die All-Time-Summen; mehr als 90 Tage Historie wird nicht gespeichert.

## TikTok Ads anbinden
1. In `.env.local` `TIKTOK_APP_ID`, `TIKTOK_APP_SECRET`, `TIKTOK_ADVERTISER_ID` setzen.
2. In der TikTok-Marketing-API-App `<APP_URL>/api/tiktok/callback` als Redirect-URL eintragen (Berechtigung für Kampagnen- und Berichtsdaten).
3. *Plattformen* → „Mit TikTok verbinden“ → „Jetzt synchronisieren“.

Beträge werden als EUR angenommen (Währung des Werbekontos wird nicht umgerechnet). Als Startdatum dient das Erstellungsdatum der Kampagne.

## Konten, Firmen und Team
- Jede Person registriert sich unter `/registrieren` und wird Inhaber ihrer Firma. Jede Firma hat eigene Kampagnen und eigene Verbindungen zu den Plattformen. Firmen sehen nie Daten anderer Firmen.
- **Rollen:** *Inhaber* (alles, inkl. Konten verbinden und Team verwalten), *Mitarbeiter* (ansehen, aktualisieren, Kampagnen vormerken), *Nur lesen*.
- **Team:** Unter `/team` erstellen Inhaber einen Einladungslink (7 Tage gültig). AdHub verschickt noch keine E-Mails; der Link wird kopiert und selbst weitergegeben.
- **Pakete:** Starter 1 Nutzer, Business bis 5, Enterprise unbegrenzt (nur beim Einladen geprüft, Bezahlung gibt es noch nicht). Das Willkommensangebot (`/registrieren?angebot=privat|firma`) startet einen Business-Test (14 bzw. 60 Tage), siehe `OFFER_TRIAL_DAYS` in `lib/accounts.ts`.
- Daten liegen in SQLite (`DATA_DIR/adhub.db`, Standard `data/`). Sitzungen sind signiert; `ADHUB_SESSION_SECRET` ist in Produktion Pflicht. Passwörter werden mit scrypt gespeichert.
- Noch nicht vorhanden: „Passwort vergessen“, E-Mail-Bestätigung, Passwort ändern, mehrere Marken/Filialen pro Firma, Single Sign-on. Alte Daten aus `store.json` (frühere Version) werden nicht übernommen.

## Automatischer Sync
- Im Serverprozess: alle `SYNC_INTERVAL_HOURS` Stunden (Standard 6, `0` = aus), erster Lauf 30 s nach dem Start. Das funktioniert nur, wo die App dauerhaft läuft (nicht bei Serverless-Hosting).
- Extern: `GET /api/cron/sync` mit Header `Authorization: Bearer <CRON_SECRET>`, z. B. von einem Cron-Dienst.
Es werden nur Plattformen synchronisiert, die konfiguriert und verbunden sind.

## YouTube
YouTube-Anzeigen laufen über Google Ads: Videokampagnen (`advertising_channel_type = VIDEO`) werden beim Google-Sync automatisch als „YouTube“ einsortiert. Eine eigene Verbindung ist nicht nötig.

## Tests
```bash
npm test
```
Abgedeckt: Zeitraum-Berechnung, Login/Sessions, Speicher (inkl. parallele Schreibvorgänge). Die Plattform-Anbindungen sind nicht automatisiert getestet, da sie echte Konten brauchen.

## Online stellen (Render)
Im Repo liegen `render.yaml` und ein `Dockerfile`. Auf render.com: *New → Blueprint* → dieses Repository wählen. Das Geheimnis für die Anmeldung (`ADHUB_SESSION_SECRET`) erzeugt Render selbst. Nach dem ersten Start `APP_URL` auf die vergebene Adresse stellen (wichtig für Weiterleitungen und OAuth). Die Daten liegen auf einer Disk unter `/data` (`DATA_DIR`), die es nur in bezahlten Plänen gibt. Redirect-URIs bei Google/Meta/TikTok müssen dann auf `<APP_URL>/api/<plattform>/callback` zeigen.

## Für Kunden gedacht
Die Oberfläche nutzt einfache Wörter (Aufrufe, Klicks, Ergebnisse statt Impressionen/CTR/Conversions, siehe `lib/plain.ts`), fasst die Zahlen in einem Satz zusammen, zeigt kurze Hinweise („Das fällt auf“) und hat eine Hilfe-Seite. AdHub liest nur; Kampagnen aus Plattform-Konten sind „nur ansehen“. Technische Einstellungen sind für Kunden hinter „Für Administratoren“ versteckt. Auf dem Handy werden Tabellen zu Karten.
