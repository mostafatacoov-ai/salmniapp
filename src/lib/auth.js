import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { connectDB } from "./db";
import { SESSION_COOKIE, sessionCookieOptions, signSession, verifySession } from "./jwt";
import { ROLE_HOME } from "./constants";
import { toPlain } from "./serialize";
import User from "./models/User";

export function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

export function verifyPassword(password, hash) {
  if (!hash) return Promise.resolve(false);
  return bcrypt.compare(password, hash);
}

export function roleHome(lang, role) {
  return `/${lang}/${ROLE_HOME[role] || ""}`;
}

export async function startSession(user) {
  const token = await signSession({
    sub: String(user._id),
    role: user.role,
    name: user.name,
    ver: user.tokenVersion || 0,
  });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, sessionCookieOptions());
}

export async function endSession() {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
}

export const getSession = cache(async () => {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
});

// The signed-in user, loaded fresh from the database on every request.
// Returns null when the account was deleted, disabled, or its role changed since sign-in.
export const getCurrentUser = cache(async () => {
  const session = await getSession();
  if (!session) return null;
  await connectDB();
  const user = await User.findById(session.sub).lean();
  if (!user || !user.isActive || user.role !== session.role || (user.tokenVersion || 0) !== (session.ver || 0)) {
    return null;
  }
  const plain = toPlain(user);
  delete plain.__v;
  return plain;
});

// For pages: makes sure someone with one of `roles` is signed in, otherwise redirects.
export async function requirePageUser(lang, roles) {
  const user = await getCurrentUser();
  if (!user) redirect(`/api/auth/logout?lang=${lang}`);
  if (roles && !roles.includes(user.role)) redirect(roleHome(lang, user.role));
  return user;
}
