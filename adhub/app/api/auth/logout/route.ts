import { NextResponse } from "next/server";
import { absolute } from "@/lib/url";
import { COOKIE } from "@/lib/auth";

export async function POST(req: Request) {
  const res = NextResponse.redirect(absolute(req, "/login"), 303);
  res.cookies.delete(COOKIE);
  return res;
}
