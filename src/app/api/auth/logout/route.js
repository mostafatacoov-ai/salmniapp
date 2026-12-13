import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/jwt";

function clearCookie() {
  const opts = sessionCookieOptions();
  const parts = [`${SESSION_COOKIE}=`, "Path=/", "Max-Age=0", "HttpOnly", "SameSite=Lax"];
  if (opts.secure) parts.push("Secure");
  return parts.join("; ");
}

// GET is used by pages to drop a stale session and land on the login screen.
// The Location header is relative so it works behind Hostinger's reverse proxy.
export async function GET(request) {
  const lang = request.nextUrl.searchParams.get("lang") === "en" ? "en" : "ar";
  return new Response(null, {
    status: 303,
    headers: { Location: `/${lang}/login`, "Set-Cookie": clearCookie(), "Cache-Control": "no-store" },
  });
}

export async function POST() {
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "Content-Type": "application/json", "Set-Cookie": clearCookie() },
  });
}
