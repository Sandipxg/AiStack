import { createHash } from "node:crypto";
import type { SearchEntry } from "@/content";
import { getCatalog } from "@/content/catalog";
import { getKind } from "@/content/taxonomy";
import { matchesIfNoneMatch } from "@/lib/search-index-cache";

type CachedIndex = {
  ref: unknown;
  body: string;
  etag: string;
};

let cached: CachedIndex | null = null;

async function getSerializedIndex(): Promise<CachedIndex> {
  const catalog = await getCatalog();
  if (cached?.ref === catalog.all) return cached;

  const entries: SearchEntry[] = catalog.all.map((r) => ({
    k: r.kind,
    s: r.slug,
    t: r.title,
    d: r.summary.slice(0, 90),
    c: getKind(r.kind)?.categories.find((c) => c.id === r.category)?.name ?? r.category,
  }));
  const body = JSON.stringify(entries);
  const etag = `"${createHash("sha256").update(body).digest("base64url").slice(0, 16)}"`;
  cached = { ref: catalog.all, body, etag };
  return cached;
}

/** Compact index for the Cmd+K palette, revalidated per session via ETag. */
export async function GET(request: Request) {
  const { body, etag } = await getSerializedIndex();
  const headers = {
    "Cache-Control": "private, no-cache",
    ETag: etag,
    Vary: "Cookie",
  };

  if (matchesIfNoneMatch(request.headers.get("if-none-match"), etag)) {
    return new Response(null, { status: 304, headers });
  }

  return new Response(body, {
    status: 200,
    headers: {
      ...headers,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}
