import type { CardData } from "@/content/card";
import type { Kind, SourceId } from "@/content/types";

export type Sort = "featured" | "newest" | "az";

export const PAGE_SIZE = 48;

export interface CatalogQuery {
  kind: Kind;
  category?: string;
}

/** Client-side search, source filter and sort helper for non-paginated lists (/search, /saved). */
export function filterAndSortCards(
  items: CardData[],
  { q = "", source = "all", sort = "featured" }: { q?: string; source?: SourceId | "all"; sort?: Sort | "relevance" },
): CardData[] {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const out = items.filter(
    (i) =>
      (source === "all" || i.source === source) &&
      terms.every((t) => `${i.title} ${i.summary} ${i.tags.join(" ")} ${i.categoryName}`.toLowerCase().includes(t)),
  );
  if (sort === "newest") out.sort((a, b) => b.added.localeCompare(a.added));
  else if (sort === "az") out.sort((a, b) => a.title.localeCompare(b.title));
  else if (sort === "featured") out.sort((a, b) => Number(b.featured) - Number(a.featured));
  return out;
}
