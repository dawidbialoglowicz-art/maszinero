import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { cache } from "react";
import { db } from "./db";

const COOKIE = "mz_session";
const MAX_AGE = 60 * 60 * 24 * 30;

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET musi mieć min. 32 znaki");
  return new TextEncoder().encode(secret);
}

// v = User.sessionVersion w chwili logowania. Gdy wersja w bazie wzrośnie (zmiana hasła,
// „wyloguj ze wszystkich urządzeń”), stare ciasteczka przestają działać.
export async function createSession(userId: string, sessionVersion: number) {
  const token = await new SignJWT({ sub: userId, v: sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export const currentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    if (!payload.sub) return null;
    const user = await db.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, name: true, email: true, accountType: true, verified: true, companyName: true, phone: true, role: true, sessionVersion: true },
    });
    // tokeny sprzed wprowadzenia wersji nie mają pola v: traktujemy je jak wersję 0
    const v = typeof payload.v === "number" ? payload.v : 0;
    if (!user || user.sessionVersion !== v) return null;
    return user;
  } catch {
    return null;
  }
});

export async function requireUser(next = "/") {
  const user = await currentUser();
  if (!user) redirect(`/logowanie?next=${encodeURIComponent(next)}`);
  return user;
}
