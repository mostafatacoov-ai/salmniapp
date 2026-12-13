// Session token helpers. Used by proxy.js and by server code, so no database imports here.
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "salimni_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

const DEV_SECRET = "dev-only-secret-change-me-dev-only-secret-change-me";

export function hasAuthSecret() {
  return Boolean(process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 32);
}

function secretKey() {
  if (hasAuthSecret()) return new TextEncoder().encode(process.env.AUTH_SECRET);
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEV_SECRET !== "true") {
    throw new Error("AUTH_SECRET is missing or shorter than 32 characters. Set it in the environment variables.");
  }
  return new TextEncoder().encode(DEV_SECRET);
}

export async function signSession({ sub, role, name, ver = 0 }) {
  return new SignJWT({ role, name, ver: Number(ver) || 0 })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secretKey());
}

export async function verifySession(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (!payload.sub || !payload.role) return null;
    return { sub: payload.sub, role: payload.role, name: payload.name, ver: Number(payload.ver) || 0 };
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  const secure = process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false";
  return { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: SESSION_MAX_AGE };
}
