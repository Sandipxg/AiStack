import type { SourceId } from "../content/types";

export type BrowserSort = "featured" | "newest" | "az" | "relevance";
export type BrowserFilters = { filter: string; source: SourceId | "all"; sort: BrowserSort };

export function readBrowserFilters(
  params: URLSearchParams,
  sources: readonly SourceId[],
  keepOrder: boolean,
): BrowserFilters {
  const source = params.get("source");
  const sort = params.get("sort");
  const defaultSort = keepOrder ? "relevance" : "featured";
  const validSorts: readonly string[] = keepOrder
    ? ["relevance", "featured", "newest", "az"]
    : ["featured", "newest", "az"];

  return {
    filter: params.get("filter") ?? "",
    source: sources.find((id) => id === source) ?? "all",
    sort: sort && validSorts.includes(sort) ? (sort as BrowserSort) : defaultSort,
  };
}

/** Update only the browser's parameters, retaining other query parameters and the hash. */
export function writeBrowserFilters(
  url: URL,
  filters: BrowserFilters,
  keepOrder: boolean,
): string {
  const params = url.searchParams;
  if (filters.filter) params.set("filter", filters.filter);
  else params.delete("filter");
  if (filters.source !== "all") params.set("source", filters.source);
  else params.delete("source");
  if (filters.sort !== (keepOrder ? "relevance" : "featured")) params.set("sort", filters.sort);
  else params.delete("sort");
  return url.pathname + url.search + url.hash;
}
