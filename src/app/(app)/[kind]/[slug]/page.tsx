import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import {
  allResources,
  SOURCES,
  getCategory,
  getKind,
  getResource,
  listResources,
  withSite,
  type ComponentResource,
  type Kind,
  type PromptResource,
  type Resource,
  type AgentResource,
  type RuleResource,
} from "@/content";
import { toCard } from "@/content/card";
import { COMPONENT_DOCS, REGISTRY_SOURCES } from "@/registry/generated";
import { Markdown } from "@/components/markdown";
import { installedName } from "@/lib/install-name";
import { LivePreview } from "@/components/live-preview";
import { HtmlPreview } from "@/components/html-preview";
import { agentInstall } from "@/content/agents";
import { ruleInstall } from "@/content/rules";
import { BackButton } from "@/components/back-button";
import { SaveButton } from "@/components/save-button";
import { LikeButton } from "@/components/like-button";
import { ShareButton } from "@/components/share-button";
import { HighlightedCodeBlock } from "@/components/highlighted-code-block";
import { CopyButton } from "@/components/copy-button";
import { OpenInClaude } from "@/components/open-in-claude";
import { PromptFiller } from "@/components/prompt-filler";
import { highlightCode } from "@/lib/highlight";
import { ResourceCard } from "@/components/resource-card";
import { Tag } from "@/components/badges";
import { Thumb } from "@/components/thumb";
import { ItemTracker } from "@/components/item-tracker";

/**
 * Only featured items are built ahead of time; every other item page is
 * rendered on its first visit and then served from the cache.
 */
export async function generateStaticParams() {
  return (await allResources()).filter((r) => r.featured).map((r) => ({ kind: r.kind, slug: r.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[kind]/[slug]">): Promise<Metadata> {
  const { kind, slug } = await params;
  const k = getKind(kind);
  const r = k && (await getResource(kind as Kind, slug));
  if (!k || !r) return {};
  const title = `${r.title} · ${k.singular}`;
  const description = `${r.summary} Free on AiStack, the UI stack for AI agents.`;
  const image = { url: `/og/${r.kind}/${r.slug}`, width: 1200, height: 630, alt: `${r.title} on AiStack` };
  return {
    title,
    description,
    alternates: { canonical: `/${r.kind}/${r.slug}` },
    openGraph: { type: "article", siteName: "AiStack", title: `${r.title} · AiStack`, description, url: `/${r.kind}/${r.slug}`, images: [image] },
    twitter: { card: "summary_large_image", title: `${r.title} · AiStack`, description, images: [image.url] },
  };
}

export default async function ResourcePage({ params }: PageProps<"/[kind]/[slug]">) {
  const { kind: kindId, slug } = await params;
  const kind = getKind(kindId);
  const r = kind && (await getResource(kind.id, slug));
  if (!kind || !r) notFound();
  const cat = getCategory(kind.id, r.category);
  const related = (await listResources(kind.id, r.category))
    .filter((x) => x.slug !== r.slug)
    .sort((a, b) => Number(!!b.featured) - Number(!!a.featured))
    .slice(0, 4)
    .map((r) => toCard(r));

  return (
    <>
      <ItemTracker kind={r.kind} slug={r.slug} />
      <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
        <article className="min-w-0 space-y-4">
          <BackButton fallbackHref={`/${kind.id}/category/${r.category}`} />
          <header className="rounded-xl border border-line bg-surface p-5 sm:p-6">
            <nav aria-label="Breadcrumb" className="mb-3 text-sm text-dim">
              <Link href={`/${kind.id}`} className="hover:text-fg">{kind.name}</Link>
              <span className="mx-1.5 text-subtle">/</span>
              <Link href={`/${kind.id}/category/${r.category}`} className="hover:text-fg">{cat?.name}</Link>
            </nav>
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{r.title}</h1>
              <div className="flex shrink-0 items-center gap-1 rounded-lg border border-line p-0.5">
                <LikeButton kind={r.kind} slug={r.slug} title={r.title} />
                <SaveButton kind={r.kind} slug={r.slug} title={r.title} withLabel />
                <ShareButton path={`/${r.kind}/${r.slug}`} title={r.title} summary={r.summary} withLabel placement="down" />
              </div>
            </div>
            <p className="mt-2 max-w-2xl text-dim sm:text-lg">{r.summary}</p>
            <div className="mt-3 flex flex-wrap gap-0.5">
              {r.tags.map((t) => (
                <Tag key={t} tag={t} />
              ))}
            </div>
          </header>

          {r.kind === "components" && <ComponentBody r={r} categoryIcon={cat?.icon ?? "Square"} />}
          {r.kind === "prompts" && <PromptBody r={r} />}
          {r.kind === "agents" && <AgentBody r={r} />}
          {r.kind === "rules" && <RuleBody r={r} />}
        </article>

        <aside className="space-y-4">
          <AgentHint r={r} />
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-bold">More in {cat?.name}</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {related.map((item) => (
              <ResourceCard key={item.slug} item={item} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}


function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** What to say to an agent that has the AiStack MCP server connected. */
function agentPrompt(r: Resource): string {
  switch (r.kind) {
    case "components":
      return `Use the AiStack MCP to install the "${r.title}" component, then add it to <screen> wired to real state.`;
    case "prompts":
      return `Use the AiStack MCP to get the "${r.title}" prompt and follow it for <target>.`;
    case "agents":
      return `Use the AiStack MCP to install the "${r.title}" subagent into .claude/agents, then use it for <task>.`;
    case "rules":
      return `Use the AiStack MCP to get the "${r.title}" rules and adapt them into this project's ${r.filename}.`;
  }
}

function AgentHint({ r }: { r: Resource }) {
  const text = agentPrompt(r);
  return (
    <section className="rounded-xl border border-line bg-brand-soft p-4">
      <h2 className="text-sm font-bold">Ask your agent</h2>
      <p className="mt-1 text-sm text-dim">With the AiStack MCP connected, paste this:</p>
      <div className="mt-2 rounded-lg border border-line bg-surface p-3 text-sm">{text}</div>
      <div className="mt-2 flex items-center justify-between">
        <Link href="/connect" className="text-xs font-medium text-brand hover:underline">Connect AiStack MCP</Link>
        <CopyButton value={text} label="Copy" />
      </div>
    </section>
  );
}

function ComponentBody({ r, categoryIcon }: { r: ComponentResource; categoryIcon: string }) {
  const local = r.localId ? REGISTRY_SOURCES[r.localId] : undefined;
  return (
    <>
      <Section title="Preview">
        {r.html != null ? (
          <div className={`${r.category === "blocks" ? "h-[600px]" : "h-[280px]"} overflow-hidden rounded-lg border border-line`}>
            <HtmlPreview html={r.html} css={r.cssCode ?? ""} className="h-full" page={r.category === "blocks"} />
          </div>
        ) : r.localId ? (
          <div
            className="scrollbar-thin relative flex max-h-[720px] min-h-[260px] items-center justify-center overflow-auto rounded-lg border border-line p-6 [transform:translateZ(0)]"
            style={{ backgroundImage: "radial-gradient(var(--line) 1px, transparent 1px)", backgroundSize: "16px 16px" }}
          >
            <LivePreview id={r.localId} />
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-line">
            <Thumb seed={r.slug} icon={categoryIcon} className="aspect-[2.6/1]" />
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line p-3 text-sm">
              <span className="text-dim">The live demo lives on {SOURCES[r.source].name}.</span>
              {r.url && (
                <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-brand hover:underline">
                  Open live demo <ExternalLink className="size-3.5" />
                </a>
              )}
            </div>
          </div>
        )}
      </Section>

      {r.html != null ? (
        <>
          <Section title="HTML">
            <HighlightedCodeBlock code={r.html} lang="html" title="index.html" maxHeight={360} />
          </Section>
          <Section title="CSS">
            <HighlightedCodeBlock code={r.cssCode ?? ""} lang="css" title="styles.css" maxHeight={420} />
          </Section>
        </>
      ) : (
      <Section title="Install">
        <HighlightedCodeBlock code={withSite(r.install)} lang="bash" title="shadcn CLI" />
        {r.altInstalls && (
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-dim hover:text-fg">Other variants ({r.altInstalls.length})</summary>
            <div className="mt-2 space-y-2">
              {r.altInstalls.map((a) => (
                <HighlightedCodeBlock key={a.label} code={a.command} lang="bash" title={a.label} />
              ))}
            </div>
          </details>
        )}
        {local && local.dependencies.length > 0 && (
          <p className="mt-3 text-sm text-dim">Dependencies: {local.dependencies.join(", ")}</p>
        )}
      </Section>
      )}

      {r.localId && COMPONENT_DOCS[r.localId] && (
        <Section title="Docs">
          {/* The first paragraph repeats the summary shown in the header. */}
          <Markdown source={COMPONENT_DOCS[r.localId].replace(/^[^#]*?(?=###)/, "").replaceAll(`@/components/ui/${r.localId}"`, `@/components/ui/${installedName(r.localId)}"`)} />
        </Section>
      )}

      {local && (
        <Section title="Code">
          <HighlightedCodeBlock code={local.code} title={`components/ui/${installedName(r.localId!)}${local.file.slice(local.file.lastIndexOf("."))}`} maxHeight={520} />
        </Section>
      )}
    </>
  );
}

async function PromptBody({ r }: { r: PromptResource }) {
  if (r.variables.length > 0) {
    const highlightedHtml = await highlightCode(r.prompt, "md");
    return (
      <PromptFiller
        prompt={r.prompt}
        variables={r.variables}
        worksWith={r.worksWith}
        highlightedHtml={highlightedHtml}
      />
    );
  }
  return (
    <>
      <Section
        title="Prompt"
        action={
          <OpenInClaude prompt={r.prompt} />
        }
      >
        <HighlightedCodeBlock code={r.prompt} lang="md" title="prompt.md" wrap />
      </Section>
      <Section title="How to use it">
        <p className="mt-3 text-sm text-dim">Works with: {r.worksWith.join(", ")}.</p>
      </Section>
    </>
  );
}

function AgentBody({ r }: { r: AgentResource }) {
  return (
    <>
      <Section title="Install">
        <HighlightedCodeBlock code={withSite(agentInstall(r.slug))} lang="bash" title="terminal" />
        <p className="mt-3 text-sm text-dim">
          Subagents live in <code className="font-mono">.claude/agents/</code> (per project) or <code className="font-mono">~/.claude/agents/</code>{" "}
          (everywhere). Claude Code delegates to one when a task matches its description, or when you ask for it by name.
        </p>
      </Section>
      <Section title="Agent file" action={<a href={`/raw/agents/${r.slug}`} className="text-xs font-medium text-brand hover:underline">Raw file</a>}>
        <HighlightedCodeBlock code={r.content} lang="md" title={`.claude/agents/${r.slug}.md`} wrap maxHeight={640} />
      </Section>
      {r.tools && r.tools.length > 0 && (
        <Section title="Tools it can use">
          <ul className="flex flex-wrap gap-1.5">
            {r.tools.map((t) => (
              <li key={t} className="rounded-md bg-surface-2 px-2 py-1 font-mono text-xs">{t}</li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

function RuleBody({ r }: { r: RuleResource }) {
  return (
    <>
      <Section title="Install">
        <HighlightedCodeBlock code={withSite(ruleInstall(r.slug, r.filename))} lang="bash" title="terminal" />
        <p className="mt-3 text-sm text-dim">
          Saves the rules as <code className="font-mono">{r.filename}</code>. The same text works as <code className="font-mono">CLAUDE.md</code> or{" "}
          <code className="font-mono">AGENTS.md</code> for other agents; rename the file to match the tool you use.
        </p>
      </Section>
      <Section title="Rules" action={<a href={`/raw/rules/${r.slug}`} className="text-xs font-medium text-brand hover:underline">Raw file</a>}>
        <HighlightedCodeBlock code={r.content} lang="md" title={r.filename} wrap maxHeight={640} />
      </Section>
    </>
  );
}
