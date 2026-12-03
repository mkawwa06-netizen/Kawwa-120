import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata = { title: "AdHub – Deine Werbung an einem Ort", description: "Alle Anzeigen und Zahlen übersichtlich an einem Ort" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de">
      <body>
        <aside className="side">
          <div className="logo">◆ AdHub</div>
          <nav aria-label="Hauptmenü">
            <Link href="/">Übersicht</Link>
            <Link href="/campaigns">Kampagnen</Link>
            <Link href="/platforms">Konten verbinden</Link>
            <Link href="/hilfe">Hilfe</Link>
          </nav>
          <form method="post" action="/api/auth/logout"><button>Abmelden</button></form>
        </aside>
        <main className="main">{children}</main>
      </body>
    </html>
  );
}
