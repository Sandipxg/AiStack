import { createHash } from "node:crypto";
import { searchIndex } from "@/content";
import { getCatalog } from "@/content/catalog";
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

  const body = JSON.stringify(await searchIndex());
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
