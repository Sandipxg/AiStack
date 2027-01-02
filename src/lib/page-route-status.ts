import { getKind } from "@/content/taxonomy";
import type { Kind } from "@/content/types";

// Pages handled outside the catalog routes. Machine endpoints retain their own
// access and error handling in the proxy and route handlers.
const PAGES = new Set(["/", "/login", "/terms", "/home", "/connect", "/saved", "/search"]);
const ENDPOINTS = ["/api/", "/og/", "/r/", "/raw/", "/preview/", "/_next/", "/.well-known/"];
const FILES = new Set(["/robots.txt", "/sitemap.xml", "/llms.txt", "/ai.txt", "/search-index.json", "/icon.svg", "/favicon.ico"]);

export async function isKnownPage(pathname: string): Promise<boolean> {
  if (pathname === "/og" || PAGES.has(pathname) || FILES.has(pathname) || ENDPOINTS.some((prefix) => pathname.startsWith(prefix))) return true;
  if (pathname === "/welcome") return true;

  const parts = pathname.split("/").filter(Boolean);
  const teaser = parts[0] === "p";
  const segments = teaser ? parts.slice(1) : parts;
  const kind = getKind(segments[0] ?? "");
  if (!kind) return false;
  if (!teaser && segments.length === 1) return true;
  if (!teaser && segments.length === 3 && segments[1] === "category") {
    return kind.categories.some((category) => category.id === segments[2]);
  }
  if (segments.length !== 2) return false;

  return resourceExists(kind.id, segments[1]);
}

// Proxy runs outside the React cache context. Check the same visibility rules
// as the catalog with a small indexed query, and briefly share repeated checks.
const checks = new Map<string, { until: number; result: Promise<boolean> }>();
let staticSlugs: Promise<Record<Kind, Set<string>>> | undefined;

async function resourceExists(kind: Kind, slug: string): Promise<boolean> {
  staticSlugs ??= import("@/content/catalog").then(({ STATIC_BY_KIND }) =>
    Object.fromEntries(Object.entries(STATIC_BY_KIND).map(([k, items]) => [k, new Set(items.map((item) => item.slug))])) as Record<Kind, Set<string>>
  );
  const base = (await staticSlugs)[kind].has(slug);
  if (!process.env.DATABASE_URL) return base;
  const key = `${kind}/${slug}`;
  const now = Date.now();
  const cached = checks.get(key);
  if (cached && cached.until > now) return cached.result;
  const result = (async () => {
    try {
      const { pool } = await import("@/lib/db-pool");
      const { rows } = await pool.query<{ hidden: boolean; custom: boolean }>(
        `select
          coalesce((select hidden or deleted_at is not null or purged from resource_override where kind = $1 and slug = $2), false) as hidden,
          exists(select 1 from custom_resource where kind = $1 and slug = $2 and published
            and ($1 <> 'components' or coalesce(data->>'html', '') <> '')) as custom`,
        [kind, slug]
      );
      return !rows[0].hidden && (base || rows[0].custom);
    } catch (error) {
      console.error("catalog route: could not check overrides", error);
      return base;
    }
  })();
  if (checks.size >= 2048) checks.clear();
  checks.set(key, { until: now + 1000, result });
  return result;
}

/** Respond before React can stream a loading shell and commit a 200 status. */
export function missingPageResponse() {
  return new Response(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Not found · AiStack</title></head><body><main><p>404</p><h1>Nothing here</h1><p>That page does not exist, or the item has moved to another category.</p><a href="/">Back home</a></main></body></html>',
    { status: 404, headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex" } },
  );
}
