import { NextResponse } from "next/server";
import { COOKIE, checkPassword, createSession, sessionMaxAge } from "@/lib/auth";

export async function POST(req: Request) {
  const form = await req.formData();
  const to = (p: string) => NextResponse.redirect(new URL(p, req.url), 303);
  if (!(await checkPassword(String(form.get("password") ?? "")))) {
    await new Promise((r) => setTimeout(r, 800)); // bremst Durchprobieren
    return to("/login?error=1");
  }
  const res = to("/");
  res.cookies.set(COOKIE, await createSession(), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: sessionMaxAge, path: "/" });
  return res;
}
