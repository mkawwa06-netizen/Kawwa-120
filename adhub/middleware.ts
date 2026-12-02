import { NextRequest, NextResponse } from "next/server";
import { COOKIE, authConfigured, verifySession } from "@/lib/auth";

const PUBLIC = ["/login", "/api/auth/", "/api/cron/"]; // Cron prüft sein eigenes Secret

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some((p) => pathname.startsWith(p))) return NextResponse.next();

  if (!authConfigured()) {
    // Ohne Passwort: nur lokal in der Entwicklung offen, in Produktion gesperrt.
    if (process.env.NODE_ENV !== "production") return NextResponse.next();
    return pathname.startsWith("/api/")
      ? NextResponse.json({ error: "ADHUB_PASSWORD ist nicht gesetzt" }, { status: 503 })
      : NextResponse.redirect(new URL("/login?error=config", req.url));
  }
  if (await verifySession(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  return pathname.startsWith("/api/")
    ? NextResponse.json({ error: "Nicht angemeldet" }, { status: 401 })
    : NextResponse.redirect(new URL("/login", req.url));
}

export const config = { matcher: ["/((?!_next/|favicon.ico).*)"] };
