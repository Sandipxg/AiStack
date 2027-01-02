import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { auth } from "@/lib/auth";
import { isAdminUser } from "@/lib/admin-identity";
import { DEV_PREVIEW } from "@/lib/dev-preview";
import { isKnownPage, missingPageResponse } from "@/lib/page-route-status";

/**
 * Access rules for the whole site.
 *
 * - The website requires sign-in. Signed-out visitors (people, search engines
 *   and link-preview bots alike) opening an item page get its public teaser
 *   (/p/...), which never contains code or content. Other pages redirect to /login.
 * - Machine endpoints used by installs and agents stay public but are rate
 *   limited per IP: MCP, registry JSON (/r), raw files for curl installs, OG images.
 * - Everything that exposes the catalog in bulk or full content for browsing
 *   (search index, raw prompts/elements, element previews) requires a session.
 *
 * The cookie check here is optimistic; API routes verify the session itself.
 */
const KINDS = new Set(["components", "prompts", "agents", "rules"]);
const ALWAYS_PUBLIC = ["/api/auth/", "/og", "/p/", "/terms", "/robots.txt", "/sitemap.xml", "/llms.txt", "/ai.txt", "/.well-known/"];
const PUBLIC_PAGES = new Set(["/", "/login"]);
/** Public machine endpoints, with requests allowed per IP per minute. */
const RATE_LIMITED: [prefix: string, perMinute: number][] = [
  ["/api/mcp", 60],
  ["/r/", 60],
  ["/raw/agents/", 30],
  ["/raw/rules/", 30],
];

/** Best-effort sliding-window limiter, per edge instance. */
const hits = new Map<string, number[]>();
function limited(key: string, perMinute: number) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > 60_000) hits.delete(k);
  return recent.length > perMinute;
}

/**
 * The admin panel is invisible to everyone but the admin: any /admin request
 * from someone else is answered exactly like a page that does not exist
 * (rewritten to an unknown path), before any admin page, layout or data is sent.
 */
async function isAdmin(request: NextRequest) {
  if (!getSessionCookie(request)) return false;
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    return isAdminUser(session?.user as { email?: string; role?: string | null } | undefined);
  } catch {
    return false;
  }
}


export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const signedIn = Boolean(getSessionCookie(request));

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (signedIn && await isAdmin(request)) {
      return NextResponse.next({ headers: { "X-Robots-Tag": "noindex, nofollow", "Cache-Control": "private, no-store" } });
    }
    return missingPageResponse();
  }

  // Check before authentication redirects and before a loading boundary can
  // stream. Catalog lookups include published custom items and hidden entries.
  if (!(await isKnownPage(pathname))) return missingPageResponse();

  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

  if (pathname === "/login" && signedIn) return NextResponse.redirect(new URL("/welcome", request.url));
  if (PUBLIC_PAGES.has(pathname) || ALWAYS_PUBLIC.some((p) => pathname.startsWith(p))) return NextResponse.next();

  for (const [prefix, perMinute] of RATE_LIMITED) {
    if (pathname.startsWith(prefix)) {
      if (limited(`${prefix}|${ip}`, perMinute)) {
        return new NextResponse("Too many requests. AiStack content may not be bulk-downloaded; see /terms.", {
          status: 429,
          headers: { "Retry-After": "60", "Content-Type": "text/plain; charset=utf-8" },
        });
      }
      return NextResponse.next();
    }
  }

  if (signedIn || DEV_PREVIEW) return NextResponse.next();

  // Signed-out request for an item page: show the public teaser instead.
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 2 && KINDS.has(parts[0])) {
    return NextResponse.rewrite(new URL(`/p/${parts[0]}/${parts[1]}`, request.url));
  }

  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (pathname.startsWith("/raw/") || pathname.startsWith("/preview/") || pathname === "/search-index.json") {
    return new NextResponse("Sign in required.", { status: 401 });
  }

  const login = new URL("/login", request.url);
  login.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg|favicon.ico).*)"],
};
