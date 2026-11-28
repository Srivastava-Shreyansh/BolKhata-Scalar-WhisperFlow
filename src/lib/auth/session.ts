import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { serverEnv } from "@/lib/env";
import { verifySessionToken, type SessionPayload } from "./jwt";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(serverEnv.authCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: serverEnv.isProduction,
    maxAge: COOKIE_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(serverEnv.authCookieName, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: serverEnv.isProduction,
    maxAge: 0,
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(serverEnv.authCookieName)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function requireApiSession(): Promise<
  { session: SessionPayload; error: null } | { session: null; error: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return {
      session: null,
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { session, error: null };
}
