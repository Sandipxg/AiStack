import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Plug } from "lucide-react";
import { allResources, latest } from "@/content";
import { toCard } from "@/content/card";
import { COLLECTIONS, collectionItems } from "@/content/collections";
import { CopyButton } from "@/components/copy-button";
import { Greeting } from "@/components/greeting";
import { GlowPanel } from "@/components/glow-panel";
import { ResourceCard } from "@/components/resource-card";
import { Icon } from "@/lib/icons";
import { SITE } from "@/lib/utils";

export const metadata: Metadata = { title: "Home" };


/**
 * Home is a launchpad, not a second sidebar: say what you are building,
 * pick up a curated bundle, see what is new, and get your agent connected.
 */
export default async function HomePage() {
  const all = await allResources();
  const fresh = (await latest(6)).map((r) => toCard(r));
  const mcpCommand = `claude mcp add --transport http aistack ${SITE.url}/api/mcp`;

  return (
    <>
      <GlowPanel className="mb-8 rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <Greeting />
        <p className="mt-2 text-dim lg:whitespace-nowrap">
          What are you building today? Pick a collection below, or press{" "}
          <kbd className="rounded border border-line bg-surface-2 px-1.5 font-mono text-xs">/</kbd> to search everything.
        </p>
      </GlowPanel>

      <div className="space-y-10">
        {COLLECTIONS.map((c) => {
          const items = collectionItems(all, c, 6).map((r) => toCard(r));
          return (
            <section key={c.id} aria-labelledby={`c-${c.id}`}>
              <div className="mb-3 flex items-end justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <Icon name={c.icon} className="size-5" />
                  </span>
                  <div>
                    <h2 id={`c-${c.id}`} className="text-lg font-bold">
                      {c.title}
                    </h2>
                    <p className="text-sm text-dim">{c.blurb}</p>
                  </div>
                </div>
                <Link href={c.href} className="hidden shrink-0 items-center gap-1 text-sm font-medium text-brand hover:underline sm:inline-flex">
                  See all <ArrowRight className="size-4" />
                </Link>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((item) => (
                  <ResourceCard key={`${item.kind}/${item.slug}`} item={item} />
                ))}
              </div>
            </section>
          );
        })}

        <section className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <div className="rounded-2xl border border-line bg-surface p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-brand">
              <Plug className="size-4" /> Get your agent set up
            </div>
            <h2 className="mt-2 text-xl font-bold">Let your agent install things for you</h2>
            <ol className="mt-4 space-y-3 text-sm">
              {[
                ["Connect the AiStack MCP server", "Your agent can search and install everything here."],
                ["Add one subagent your team needs", "Try a code reviewer or a security auditor."],
                ["Drop rules into your project", "A CLAUDE.md or Cursor rules file for your stack."],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">{i + 1}</span>
                  <span>
                    <span className="font-medium">{t}</span>
                    <span className="block text-dim">{d}</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-5 flex items-center gap-1 rounded-lg border border-line bg-surface-2 py-1 pl-3 pr-1">
              <code className="min-w-0 flex-1 truncate font-mono text-xs">{mcpCommand}</code>
              <CopyButton value={mcpCommand} />
            </div>
            <Link href="/connect" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">
              Setup for Cursor, VS Code and others <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-6">
            <h2 className="text-lg font-bold">Make the most of it</h2>
            <ul className="mt-4 space-y-3 text-sm text-dim">
              {[
                "Every component has a live preview and installs with one command.",
                "Bookmark anything to find it again under Saved.",
                "Share items with your team; links unfurl with a preview.",
                "Your agent can search and install everything through MCP.",
              ].map((t) => (
                <li key={t} className="flex gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-emerald-500" /> {t}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="fresh">
          <div className="mb-3">
            <h2 id="fresh" className="text-lg font-bold">
              Just added
            </h2>
            <p className="text-sm text-dim">The newest components, prompts, subagents and rules.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {fresh.map((item) => (
              <ResourceCard key={`${item.kind}/${item.slug}`} item={item} />
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
