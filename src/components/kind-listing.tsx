import Link from "next/link";
import { countByCategory, listResources, SOURCES, type KindInfo } from "@/content";
import { toCard } from "@/content/card";
import { PAGE_SIZE } from "@/lib/catalog-query";
import { cn } from "@/lib/utils";
import { ResourceBrowser } from "./resource-browser";

/** Listing for one kind, optionally narrowed to one category. */
export async function KindListing({ kind, category }: { kind: KindInfo; category?: string }) {
  const [items, all, counts] = await Promise.all([listResources(kind.id, category), listResources(kind.id), countByCategory(kind.id)]);
  const total = all.length;
  const cat = kind.categories.find((c) => c.id === category);
  const sourceIds = [...new Set(items.map((i) => i.source))];
  const categories = kind.categories.filter((c) => counts[c.id] || c.id === category);

  const firstPage = [...items]
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .slice(0, PAGE_SIZE)
    .map((r) => toCard(r));

  return (
    <>
      <header className="mb-6">
        <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-xs text-subtle">
          <Link href="/home" className="hover:text-fg">Home</Link>
          <span>/</span>
          {cat ? (
            <>
              <Link href={`/${kind.id}`} className="hover:text-fg">{kind.name}</Link>
              <span>/</span>
              <span className="text-dim">{cat.name}</span>
            </>
          ) : (
            <span className="text-dim">{kind.name}</span>
          )}
        </nav>

        <h1 className="flex items-baseline gap-3 text-3xl font-black tracking-tight">
          {cat ? cat.name : kind.name}
          <span className="text-base font-semibold tabular-nums text-subtle">{items.length.toLocaleString("en-US")}</span>
        </h1>
        <p className="mt-1.5 max-w-2xl text-[15px] text-dim">{cat ? cat.description : kind.description}</p>

        <nav aria-label={`${kind.name} categories`} className="mt-5 flex flex-wrap gap-2">
          <Pill href={`/${kind.id}`} active={!category} label="All" count={total} />
          {categories.map((c) => (
            <Pill key={c.id} href={`/${kind.id}/category/${c.id}`} active={c.id === category} label={c.name} count={counts[c.id] ?? 0} />
          ))}
        </nav>
      </header>
      <ResourceBrowser
        items={firstPage}
        total={items.length}
        sources={sourceIds.map((id) => ({ id, name: SOURCES[id].name }))}
        query={{ kind: kind.id, category }}
      />
    </>
  );
}

function Pill({ href, active, label, count }: { href: string; active: boolean; label: string; count: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition",
        active ? "bg-fg text-bg" : "border border-line bg-surface text-dim hover:border-subtle hover:text-fg",
      )}
    >
      {label}
      <span className={cn("text-[11px] tabular-nums", active ? "opacity-60" : "text-subtle")}>{count}</span>
    </Link>
  );
}
