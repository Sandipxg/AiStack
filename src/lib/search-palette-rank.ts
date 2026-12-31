import type { SearchEntry } from "@/content";
import { KINDS } from "@/content/taxonomy";
import type { Kind } from "@/content/types";
import { prepareQuery, prepareSearchItem, scorePrecomputedItem, type PrecomputedSearchItem } from "./search-rank";

export interface IndexedSearchEntry {
  entry: SearchEntry;
  searchable: PrecomputedSearchItem;
}

export interface PaletteGroup {
  kind: Kind;
  items: SearchEntry[];
}

export interface PaletteRankResult {
  groups: PaletteGroup[];
  totals: Record<string, number>;
}

const VALID_KINDS = new Set<string>(KINDS.map((k) => k.id));

export function isSearchIndex(value: unknown): value is SearchEntry[] {
  return Array.isArray(value) && value.every((entry: unknown) => {
    if (!entry || typeof entry !== "object") return false;
    const e = entry as Partial<SearchEntry>;
    return typeof e.k === "string" && VALID_KINDS.has(e.k) &&
      typeof e.s === "string" && typeof e.t === "string" && typeof e.d === "string" && typeof e.c === "string";
  });
}

export function buildIndexedEntries(entries: SearchEntry[]): IndexedSearchEntry[] {
  const indexed = new Array<IndexedSearchEntry>(entries.length);
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    indexed[i] = {
      entry,
      searchable: prepareSearchItem({ title: entry.t, body: `${entry.d} ${entry.c}` }),
    };
  }
  return indexed;
}

/**
 * Rank palette entries into per-kind top-K buckets without sorting every hit.
 * Preserves exact stable descending score order relative to input order.
 */
export function rankPaletteEntries(
  entries: IndexedSearchEntry[],
  query: string,
  kind: Kind | "all",
  perGroup = 5,
  singleKindLimit = 30,
): PaletteRankResult {
  const prepared = prepareQuery(query);
  if (!prepared.terms.length) return { groups: [], totals: {} };

  const limit = kind === "all" ? perGroup : singleKindLimit;
  const totals: Record<string, number> = {};
  const buckets = new Map<Kind, { entry: SearchEntry; score: number }[]>();

  for (let i = 0; i < entries.length; i++) {
    const item = entries[i];
    const k = item.entry.k;
    if (kind !== "all" && k !== kind) continue;

    const score = scorePrecomputedItem(item.searchable, prepared);
    if (score <= 0) continue;

    totals[k] = (totals[k] ?? 0) + 1;

    let bucket = buckets.get(k);
    if (!bucket) {
      bucket = [];
      buckets.set(k, bucket);
    }

    if (bucket.length === limit && score <= bucket[limit - 1].score) continue;

    // Insert strictly after equal scores so earlier entries win ties, matching stable sort.
    let pos = bucket.length;
    while (pos > 0 && score > bucket[pos - 1].score) pos--;
    bucket.splice(pos, 0, { entry: item.entry, score });
    if (bucket.length > limit) bucket.pop();
  }

  const groups: PaletteGroup[] = [];
  for (const k of KINDS) {
    const bucket = buckets.get(k.id);
    if (bucket && bucket.length) {
      groups.push({ kind: k.id, items: bucket.map((x) => x.entry) });
    }
  }

  return { groups, totals };
}
