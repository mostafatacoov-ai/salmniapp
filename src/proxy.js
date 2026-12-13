import { NextResponse } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/jwt";
import { DEFAULT_LOCALE, LOCALES, ROLE_HOME } from "@/lib/constants";

// Which signed-in roles may open each section of the site.
const PROTECTED = {
  admin: ["ADMIN"],
  client: ["CLIENT"],
  contractor: ["CONTRACTOR"],
  advisor: ["ADVISOR"],
  account: ["ADMIN", "CLIENT", "CONTRACTOR", "ADVISOR"],
  dashboard: ["ADMIN", "CLIENT", "CONTRACTOR", "ADVISOR"],
};
const GUEST_ONLY = new Set(["login", "register"]);

// Next.js turns same-origin redirect URLs into relative "Location" headers,
// so redirects keep working behind Hostinger's reverse proxy.
// They depend on who is signed in, so a shared cache must never keep one.
function redirectTo(request, path) {
  const res = NextResponse.redirect(new URL(path, request.url), 307);
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export async function proxy(request) {
  const { pathname, search } = request.nextUrl;
  const [, first = "", section = ""] = pathname.split("/");

  if (!LOCALES.includes(first)) {
    const saved = request.cookies.get("lang")?.value;
    const lang = LOCALES.includes(saved) ? saved : DEFAULT_LOCALE;
    return redirectTo(request, `/${lang}${pathname === "/" ? "" : pathname}${search}`);
  }

  const lang = first;
  const needsRoles = PROTECTED[section];
  if (!needsRoles && !GUEST_ONLY.has(section)) return NextResponse.next();

  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  if (needsRoles) {
    if (!session) return redirectTo(request, `/${lang}/login?next=${encodeURIComponent(pathname + search)}`);
    if (section === "dashboard" || !needsRoles.includes(session.role)) {
      return redirectTo(request, `/${lang}/${ROLE_HOME[session.role] || ""}`);
    }
  }

  if (GUEST_ONLY.has(section) && session && ROLE_HOME[session.role]) {
    return redirectTo(request, `/${lang}/${ROLE_HOME[session.role]}`);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
