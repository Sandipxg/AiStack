import { NavLink } from "./nav-link";
import { KINDS, countByCategory, kindCounts } from "@/content";
import { Icon } from "@/lib/icons";
import { cn } from "@/lib/utils";


/** dev.to-style left rail: main links, then every component category with counts. */
export async function LeftSidebar({ className }: { className?: string }) {
  const [counts, totals] = await Promise.all([countByCategory("components"), kindCounts()]);
  const MAIN = [
    { href: "/home", label: "Home", icon: "Home" },
    ...KINDS.map((k) => ({ href: `/${k.id}`, label: k.name, icon: k.icon, count: totals[k.id] })),
    { href: "/saved", label: "Saved", icon: "Bookmark" },
    { href: "/connect", label: "Connect your agent", icon: "Plug" },
  ];
  const components = KINDS[0];
  return (
    <nav aria-label="Main" className={cn("space-y-6 text-[15px]", className)}>
      <ul className="space-y-0.5">
        {MAIN.map((l) => (
          <li key={l.href}>
            <NavLink
              href={l.href}
              excludePrefix={l.href === "/components" ? "/components/category/" : undefined}
              className="group flex items-center gap-3 rounded-lg px-3 py-2 text-fg hover:bg-brand-soft hover:text-brand"
            >
              <Icon name={l.icon} className="size-[18px] text-dim group-aria-[current=page]:text-brand" />
              <span className="flex-1">{l.label}</span>
              {"count" in l && <span className="text-xs tabular-nums text-subtle group-aria-[current=page]:text-brand-text">{l.count}</span>}
            </NavLink>
          </li>
        ))}
      </ul>
      <div>
        <h2 className="px-3 pb-2 text-sm font-bold">Component categories</h2>
        <ul className="space-y-0.5">
          {components.categories.filter((c) => counts[c.id]).map((c) => (
            <li key={c.id}>
              <NavLink
                href={`/components/category/${c.id}`}
                className="group flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-dim hover:bg-brand-soft hover:text-brand"
              >
                <Icon name={c.icon} className="size-4" />
                <span className="flex-1">{c.name}</span>
                <span className="text-xs tabular-nums text-subtle group-aria-[current=page]:text-brand-text">{counts[c.id] ?? 0}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
