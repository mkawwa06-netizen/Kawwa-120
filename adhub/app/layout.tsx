import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata = { title: "AdHub – Zentrale für Ads", description: "Alle Kampagnen an einem Ort" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de">
      <body>
        <aside className="side">
          <div className="logo">◆ AdHub</div>
          <nav>
            <Link href="/">Dashboard</Link>
            <Link href="/campaigns">Kampagnen</Link>
            <Link href="/platforms">Plattformen</Link>
          </nav>
          <form method="post" action="/api/auth/logout"><button>Abmelden</button></form>
        </aside>
        <main className="main">{children}</main>
      </body>
    </html>
  );
}
