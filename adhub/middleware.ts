import { absolute } from "@/lib/url";
import { NextRequest, NextResponse } from "next/server";
import { COOKIE, authConfigured, verifySessionToken } from "@/lib/auth";

const PUBLIC = ["/login", "/registrieren", "/einladung/", "/api/auth/", "/api/cron/"]; // Cron prüft sein eigenes Secret

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some((p) => pathname.startsWith(p))) return NextResponse.next();
  const isApi = pathname.startsWith("/api/");

  if (!authConfigured())
    return isApi
      ? NextResponse.json({ error: "ADHUB_SESSION_SECRET ist nicht gesetzt" }, { status: 503 })
      : NextResponse.redirect(absolute(req, "/login?error=config"));

  if (await verifySessionToken(req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  return isApi ? NextResponse.json({ error: "Nicht angemeldet" }, { status: 401 }) : NextResponse.redirect(absolute(req, "/login"));
}

export const config = { matcher: ["/((?!_next/|favicon.ico).*)"] };
