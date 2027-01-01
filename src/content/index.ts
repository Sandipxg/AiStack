import { prepareQuery, scoreSearchItem } from "@/lib/search-rank";
import { SITE } from "@/lib/utils";
import { agentInstall } from "./agents";
import { ruleInstall } from "./rules";
import { getCatalog } from "./catalog";
import { KINDS, getKind } from "./taxonomy";
import type { Kind, Resource } from "./types";

export * from "./types";
export { KINDS, SOURCES, getKind, getCategory, KIND_IDS } from "./taxonomy";

/** Replace the {{SITE}} placeholder used in install commands with this site's URL. */
export function withSite(text: string): string {
  return text.replaceAll("{{SITE}}", SITE.url);
}

/** Every item visitors can see (repo items plus admin changes). */
export async function allResources(): Promise<Resource[]> {
  return (await getCatalog()).all;
}

export async function listResources(kind: Kind, category?: string): Promise<Resource[]> {
  const items = (await getCatalog()).byKind[kind];
  return category ? items.filter((r) => r.category === category) : items;
}

export async function getResource(kind: Kind, slug: string): Promise<Resource | undefined> {
  return (await getCatalog()).get(kind, slug);
}

export async function countByCategory(kind: Kind): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const r of (await getCatalog()).byKind[kind]) out[r.category] = (out[r.category] ?? 0) + 1;
  return out;
}

/** Rounded-down, visitor-visible catalog count for display. */
export async function catalogCountLabel(): Promise<string> {
  const total = (await getCatalog()).all.length;
  return `${(Math.floor(total / 100) * 100).toLocaleString("en-US")}+`;
}

export async function kindCounts(): Promise<Record<Kind, number>> {
  const { byKind } = await getCatalog();
  return Object.fromEntries(KINDS.map((k) => [k.id, byKind[k.id].length])) as Record<Kind, number>;
}

export async function featured(limit = 12): Promise<Resource[]> {
  const { byKind } = await getCatalog();
  // Interleave kinds so the home feed is not just components.
  const buckets = KINDS.map((k) => byKind[k.id].filter((r) => r.featured));
  const out: Resource[] = [];
  for (let i = 0; out.length < limit && buckets.some((b) => b[i]); i++) {
    for (const b of buckets) if (b[i] && out.length < limit) out.push(b[i]);
  }
  return out;
}

export async function latest(limit = 12): Promise<Resource[]> {
  return [...(await getCatalog()).all].sort((a, b) => b.added.localeCompare(a.added)).slice(0, limit);
}

/** Ranked, typo-tolerant search used by the MCP server and the search page. */
export async function search(query: string, kind?: Kind, limit = 20): Promise<Resource[]> {
  const prepared = prepareQuery(query);
  if (!prepared.terms.length) return [];
  const catalog = await getCatalog();
  const pool = kind ? catalog.byKind[kind] : catalog.all;
  const hits: { r: Resource; score: number }[] = [];
  for (let i = 0; i < pool.length; i++) {
    const r = pool[i];
    const score = scoreSearchItem(
      { title: r.title, body: `${r.summary} ${r.tags.join(" ")} ${r.category}`, featured: r.featured },
      prepared,
    );
    if (score > 0) hits.push({ r, score });
  }
  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, limit).map((x) => x.r);
}

export function hrefFor(r: Pick<Resource, "kind" | "slug">) {
  return `/${r.kind}/${r.slug}`;
}

/** The single command or text an agent needs to use this resource. */
export function primaryAction(r: Resource): { label: string; value: string } {
  switch (r.kind) {
    case "components":
      return r.html != null
        ? { label: "HTML + CSS", value: `${r.html}\n\n<style>\n${r.cssCode ?? ""}\n</style>` }
        : { label: "Install", value: withSite(r.install) };
    case "prompts":
      return { label: "Prompt", value: r.prompt };
    case "agents":
      return { label: "Install", value: withSite(agentInstall(r.slug)) };
    case "rules":
      return { label: "Install", value: withSite(ruleInstall(r.slug, r.filename)) };
  }
}

/** Compact record shipped to the client for the search palette. */
export interface SearchEntry {
  k: Kind;
  s: string;
  t: string;
  d: string;
  c: string;
}

export async function searchIndex(): Promise<SearchEntry[]> {
  return (await getCatalog()).all.map((r) => ({
    k: r.kind,
    s: r.slug,
    t: r.title,
    d: r.summary.slice(0, 90),
    c: getKind(r.kind)?.categories.find((c) => c.id === r.category)?.name ?? r.category,
  }));
}
