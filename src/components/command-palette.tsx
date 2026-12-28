"use client";

import { ArrowRight, CornerDownLeft, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import type { SearchEntry } from "@/content";
import { KINDS } from "@/content/taxonomy";
import type { Kind } from "@/content/types";
import { Icon } from "@/lib/icons";
import { restoreFocusToOpener } from "@/lib/restore-focus.mjs";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";
import { SearchShortcut } from "./search-shortcut";

const KIND_STYLE: Record<Kind, string> = {
  components: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  prompts: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  agents: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  rules: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
};

const PER_GROUP = 5;

/** Wrap every occurrence of the query terms in <mark>. */
function Highlight({ text, terms }: { text: string; terms: string[] }) {
  if (!terms.length) return <>{text}</>;
  const re = new RegExp(`(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "ig");
  return (
    <>
      {text.split(re).map((part, i) =>
        i % 2 ? (
          <mark key={i} className="rounded-sm bg-brand/15 px-0.5 text-inherit">
            {part}
          </mark>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

function score(e: SearchEntry, terms: string[]) {
  const t = e.t.toLowerCase();
  const hay = `${t} ${e.d} ${e.c}`.toLowerCase();
  let s = 0;
  for (const term of terms) {
    if (!hay.includes(term)) return -1;
    s += t === term ? 10 : t.startsWith(term) ? 6 : t.includes(term) ? 3 : 1;
  }
  return s;
}

/** Whether a key press belongs to a field the person is typing or choosing in. */
function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || target.matches("input, textarea, select"));
}

/** The header search box and its Cmd/Ctrl+K results panel. */
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<Kind | "all">("all");
  const [active, setActive] = useState(0);
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!open) opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setOpen(!open);
      } else if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey && !isTyping(e.target)) {
        e.preventDefault();
        if (!open) {
          opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          setOpen(true);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => input.current?.focus());
    if (!index) {
      fetch("/search-index.json")
        .then((r) => r.json())
        .then(setIndex)
        .catch(() => setIndex([]));
    }
  }, [open, index]);

  const terms = useMemo(() => q.toLowerCase().split(/\s+/).filter(Boolean), [q]);

  /** Results grouped by kind, best matches first; flat list for keyboard navigation. */
  const { groups, flat, totals } = useMemo(() => {
    const empty = { groups: [] as { kind: Kind; items: SearchEntry[] }[], flat: [] as SearchEntry[], totals: {} as Record<string, number> };
    if (!index || !terms.length) return empty;
    const ranked = index
      .filter((e) => kind === "all" || e.k === kind)
      .map((e) => ({ e, s: score(e, terms) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.e);
    const totals: Record<string, number> = {};
    for (const e of ranked) totals[e.k] = (totals[e.k] ?? 0) + 1;
    const groups = KINDS.map((k) => ({ kind: k.id, items: ranked.filter((e) => e.k === k.id).slice(0, kind === "all" ? PER_GROUP : 30) })).filter(
      (g) => g.items.length,
    );
    return { groups, flat: groups.flatMap((g) => g.items), totals };
  }, [index, terms, kind]);

  useEffect(() => {
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const close = () => {
    setOpen(false);
    setQ("");
    setActive(0);
  };
  const go = (e: SearchEntry) => {
    close();
    router.push(`/${e.k}/${e.s}`);
  };
  const seeAll = () => {
    const query = q.trim();
    close();
    router.push(`/search?q=${encodeURIComponent(query)}${kind !== "all" ? `&kind=${kind}` : ""}`);
  };
  const total = Object.values(totals).reduce((a, b) => a + b, 0);

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) setOpen(true);
        else close();
      }}
    >
      <button
        type="button"
        onClick={(event) => {
          opener.current = event.currentTarget;
          setOpen(true);
        }}
        aria-label="Search"
        className="flex size-9 items-center justify-center rounded-lg text-dim hover:bg-surface-2 hover:text-fg md:hidden"
      >
        <Search className="size-[18px]" />
      </button>
      <button
        type="button"
        onClick={(event) => {
          opener.current = event.currentTarget;
          setOpen(true);
        }}
        className="hidden h-10 w-full items-center gap-2.5 rounded-xl border border-line bg-surface-2/70 px-3.5 text-sm text-subtle shadow-sm transition hover:border-subtle hover:bg-surface md:flex"
      >
        <Search className="size-4" />
        <span className="flex-1 text-left">Search components, prompts, agents, rules…</span>
        <SearchShortcut kbd />
      </button>

      {open && (
        <DialogContent
          aria-modal="true"
          showCloseButton={false}
          overlayClassName="backdrop-blur-sm"
          onCloseAutoFocus={(event) => {
            restoreFocusToOpener(event, opener.current);
            opener.current = null;
          }}
          className="fixed left-1/2 top-[8vh] z-50 flex max-h-[80vh] w-[calc(100%-1.5rem)] max-w-2xl sm:max-w-2xl -translate-x-1/2 translate-y-0 flex-col gap-0 overflow-hidden rounded-2xl border border-line bg-surface p-0 shadow-2xl outline-none sm:top-[10vh] sm:w-[calc(100%-2rem)]"
        >
          <DialogTitle className="sr-only">Search</DialogTitle>
          <div className="flex items-center gap-3 border-b border-line px-4">
            <Search className="size-5 text-brand" />
            <input
              ref={input}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setActive(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActive((a) => Math.min(a + 1, flat.length));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActive((a) => Math.max(a - 1, 0));
                } else if (e.key === "Enter") {
                  if (flat[active]) go(flat[active]);
                  else if (q.trim()) seeAll();
                }
              }}
              placeholder="What are you building?"
              role="combobox"
              aria-expanded="true"
              aria-controls="palette-results"
              aria-activedescendant={flat[active] ? `pr-${active}` : undefined}
              className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-subtle"
            />
            {q && (
              <button onClick={() => setQ("")} aria-label="Clear" className="rounded-md p-1 text-subtle hover:text-fg">
                <X className="size-4" />
              </button>
            )}
          </div>

          <div className="scrollbar-thin flex gap-1 overflow-x-auto border-b border-line px-3 py-2" role="tablist" aria-label="Filter by type">
            {[{ id: "all" as const, name: "All" }, ...KINDS].map((k) => (
              <button
                key={k.id}
                role="tab"
                aria-selected={kind === k.id}
                onClick={() => {
                  setKind(k.id);
                  setActive(0);
                  input.current?.focus();
                }}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition",
                  kind === k.id ? "bg-fg text-bg" : "text-dim hover:bg-surface-2 hover:text-fg",
                )}
              >
                {k.name}
                {terms.length > 0 && (
                  <span className={cn("tabular-nums", kind === k.id ? "opacity-70" : "text-subtle")}>
                    {k.id === "all" ? total : (totals[k.id] ?? 0)}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div ref={list} id="palette-results" role="listbox" className="scrollbar-thin flex-1 overflow-y-auto p-2">
            {!index && <p className="p-8 text-center text-sm text-dim">Loading the catalog…</p>}
            {index && !terms.length && (
              <div className="p-6 text-center">
                <p className="text-sm font-medium">Search 7,400+ components, prompts, subagents and rules</p>
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {["approval card", "marquee", "code review", "next.js", "typescript", "loader"].map((s) => (
                    <button
                      key={s}
                      onClick={() => setQ(s)}
                      className="rounded-full border border-line px-3 py-1 text-xs text-dim hover:border-brand hover:text-brand"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {index && terms.length > 0 && flat.length === 0 && (
              <p className="p-8 text-center text-sm text-dim">
                Nothing matches “{q}”{kind !== "all" ? ` in ${KINDS.find((k) => k.id === kind)?.name}` : ""}. Try fewer words.
              </p>
            )}
            {groups.map((g) => {
              const info = KINDS.find((k) => k.id === g.kind)!;
              return (
                <div key={g.kind} className="mb-2">
                  <div className="flex items-center justify-between px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-subtle">
                    <span>{info.name}</span>
                    {kind === "all" && (totals[g.kind] ?? 0) > PER_GROUP && (
                      <button onClick={() => setKind(g.kind)} className="normal-case tracking-normal text-brand hover:underline">
                        All {totals[g.kind]} →
                      </button>
                    )}
                  </div>
                  {g.items.map((e) => {
                    const i = flat.indexOf(e);
                    return (
                      <div
                        key={`${e.k}/${e.s}`}
                        id={`pr-${i}`}
                        data-index={i}
                        role="option"
                        aria-selected={i === active}
                        onMouseMove={() => setActive(i)}
                        onClick={() => go(e)}
                        className={cn("flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2", i === active && "bg-surface-2")}
                      >
                        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", KIND_STYLE[e.k])}>
                          <Icon name={info.icon} className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">
                            <Highlight text={e.t} terms={terms} />
                          </span>
                          <span className="block truncate text-xs text-dim">
                            <span className="font-medium text-fg/70">{e.c}</span> · <Highlight text={e.d} terms={terms} />
                          </span>
                        </span>
                        {i === active ? <CornerDownLeft className="size-4 shrink-0 text-subtle" /> : null}
                      </div>
                    );
                  })}
                </div>
              );
            })}
            {terms.length > 0 && flat.length > 0 && (
              <button
                data-index={flat.length}
                onMouseMove={() => setActive(flat.length)}
                onClick={seeAll}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-brand",
                  active === flat.length && "bg-surface-2",
                )}
              >
                See all {total} results with previews
                <ArrowRight className="size-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-4 border-t border-line px-4 py-2 text-[11px] text-subtle">
            <span>
              <kbd className="font-mono">↑↓</kbd> navigate
            </span>
            <span>
              <kbd className="font-mono">↵</kbd> open
            </span>
            <span>
              <kbd className="font-mono">esc</kbd> close
            </span>
            <span className="ml-auto hidden sm:inline">Tip: press / anywhere to search</span>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
