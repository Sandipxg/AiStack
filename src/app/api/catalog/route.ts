import { getCategory, getKind, listResources, SOURCES, type SourceId } from "@/content";
import { toCard } from "@/content/card";
import { PAGE_SIZE, type Sort } from "@/lib/catalog-query";
import { DEV_PREVIEW } from "@/lib/dev-preview";
import { getSessionUser } from "@/lib/session";

const VALID_SORTS = new Set<Sort>(["featured", "newest", "az"]);

/**
 * Paginated, filtered, and sorted cards for large category/kind listings.
 * Always capped at PAGE_SIZE per request; requires a session in production.
 */
export async function GET(request: Request) {
  if (!DEV_PREVIEW && !(await getSessionUser())) {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const kind = getKind(searchParams.get("kind") ?? "");
  if (!kind) {
    return Response.json({ error: "Invalid kind." }, { status: 400 });
  }

  const category = searchParams.get("category") || undefined;
  if (category && !kind.categories.some((c) => c.id === category)) {
    return Response.json({ error: "Invalid category." }, { status: 400 });
  }

  const q = (searchParams.get("q") ?? "").trim().slice(0, 200);
  const sourceParam = searchParams.get("source") ?? "all";
  if (sourceParam !== "all" && !Object.hasOwn(SOURCES, sourceParam)) {
    return Response.json({ error: "Invalid source." }, { status: 400 });
  }
  const source = sourceParam as SourceId | "all";
  const sortParam = (searchParams.get("sort") ?? "featured") as Sort;
  const sort: Sort = VALID_SORTS.has(sortParam) ? sortParam : "featured";
  const offset = Math.max(0, Number.parseInt(searchParams.get("offset") ?? "0", 10) || 0);
  const limit = Math.min(PAGE_SIZE, Math.max(1, Number.parseInt(searchParams.get("limit") ?? String(PAGE_SIZE), 10) || PAGE_SIZE));

  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const raw = await listResources(kind.id, category);
  const filtered = raw.filter((r) => {
    if (source !== "all" && r.source !== source) return false;
    if (!terms.length) return true;
    const catName = getCategory(r.kind, r.category)?.name ?? r.category;
    const hay = `${r.title} ${r.summary} ${r.tags.join(" ")} ${catName}`.toLowerCase();
    return terms.every((t) => hay.includes(t));
  });

  if (sort === "newest") filtered.sort((a, b) => b.added.localeCompare(a.added));
  else if (sort === "az") filtered.sort((a, b) => a.title.localeCompare(b.title));
  else filtered.sort((a, b) => Number(b.featured) - Number(a.featured));

  const items = filtered.slice(offset, offset + limit).map((r) => toCard(r));
  return Response.json({ items, total: filtered.length }, { headers: { "Cache-Control": "private, max-age=30" } });
}
