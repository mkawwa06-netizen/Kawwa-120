import "./globals.css";
import type { ReactNode } from "react";

export const metadata = { title: "AdHub – Deine Werbung an einem Ort", description: "Alle Anzeigen und Zahlen übersichtlich an einem Ort" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
