import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Boxes, CircleHelp, FileText, KeyRound, ListTree, Package, Search, Sparkles, Terminal } from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { CodeBlock } from "@/components/code-block";
import { CopyButton } from "@/components/copy-button";
import { ConnectTabs } from "@/components/connect-tabs";
import { LogoMark } from "@/components/logo";
import { SITE } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Connect your agent",
  description: "Add the AiStack MCP server to Claude Code, Cursor, VS Code, Windsurf, Claude Desktop or Codex in under a minute.",
};

const TOOLS = [
  { name: "search", icon: Search, desc: "Find components, prompts, subagents and rules by keyword.", example: 'search("approval card")' },
  { name: "list_categories", icon: ListTree, desc: "Every type and category, with item counts.", example: 'list_categories("components")' },
  { name: "list_resources", icon: Boxes, desc: "Everything in one type or category.", example: 'list_resources("agents", "quality-security")' },
  { name: "get_resource", icon: FileText, desc: "Full details: summary, files, install command or prompt text.", example: 'get_resource("agents", "code-reviewer")' },
  { name: "get_install_command", icon: Package, desc: "The exact command for a component, subagent or rules file.", example: 'get_install_command("components", "approval-card")' },
  { name: "get_prompt", icon: Terminal, desc: "The full text of a prompt and its placeholders.", example: 'get_prompt("root-cause-first")' },
];

const TRY = [
  "Find an approval card on AiStack and add it to my deploy page, wired to our mutation.",
  "Install the code-reviewer subagent from AiStack into this project.",
  "Get AiStack's Next.js rules and turn them into a CLAUDE.md for this repo.",
  "Show me AiStack components for an AI chat interface and install the best composer.",
];

const FAQ = [
  ["Do I need an API key?", "No. The server is public and read-only: it can search the catalog and return install commands, nothing else."],
  ["My client doesn't show the tools", "Restart the client after adding the server, and check it is enabled in the client's MCP settings. For stdio-only clients use the mcp-remote bridge shown under Other clients."],
  ["Does my agent run the install commands?", "Your agent decides, and most clients ask for your approval before running a command. The commands are ordinary shadcn or curl commands you can also run yourself."],
  ["Is my code sent to AiStack?", "No. Your agent only sends search words and item names. Installs download files from AiStack into your project."],
];

export default function ConnectPage() {
  const url = `${SITE.url}/api/mcp`;

  return (
    <PageShell>
      <div className="mx-auto max-w-4xl space-y-10">
        {/* hero */}
        <section className="relative overflow-hidden rounded-2xl border border-line bg-surface p-6 sm:p-8">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(55% 90% at 100% 0%, color-mix(in oklab, #7c3aed 16%, transparent), transparent 70%), radial-gradient(40% 80% at 0% 100%, color-mix(in oklab, #3b82f6 14%, transparent), transparent 70%)",
            }}
          />
          <div className="relative">
            <div className="flex items-center gap-3">
              <LogoMark className="size-10" />
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" /> Live · no API key
              </span>
            </div>
            <h1 className="mt-5 text-3xl font-black tracking-tight sm:text-4xl">Connect your agent</h1>
            <p className="mt-2 max-w-2xl text-dim sm:text-lg">
              Add AiStack to your coding agent once. Then just ask for what you need, and it searches the whole catalog and installs it in your project.
            </p>
            <div className="mt-6 flex max-w-xl items-center gap-2 rounded-xl border border-line bg-bg/80 py-1.5 pl-4 pr-1.5 backdrop-blur">
              <span className="text-xs font-semibold uppercase tracking-wider text-subtle">Server</span>
              <code className="min-w-0 flex-1 truncate font-mono text-sm">{url}</code>
              <CopyButton value={url} label="Copy" className="bg-surface ring-1 ring-line" />
            </div>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-dim">
              <span className="flex items-center gap-1.5"><KeyRound className="size-4" /> No sign-in needed for agents</span>
              <span className="flex items-center gap-1.5"><Sparkles className="size-4" /> Streamable HTTP</span>
              <span className="flex items-center gap-1.5"><Package className="size-4" /> 6 tools, read-only</span>
            </div>
          </div>
        </section>

        {/* setup */}
        <section aria-labelledby="setup">
          <h2 id="setup" className="text-xl font-bold">1. Add the server to your client</h2>
          <p className="mb-4 mt-1 text-sm text-dim">Pick the tool you use. Takes under a minute.</p>
          <ConnectTabs url={url} />
        </section>

        {/* try it */}
        <section aria-labelledby="try">
          <h2 id="try" className="text-xl font-bold">2. Ask for something</h2>
          <p className="mb-4 mt-1 text-sm text-dim">Paste one of these into your agent to check everything works.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {TRY.map((t) => (
              <div key={t} className="group flex items-start gap-3 rounded-xl border border-line bg-surface p-4 transition hover:border-subtle">
                <span className="mt-0.5 text-brand">›</span>
                <p className="flex-1 text-sm leading-6">{t}</p>
                <CopyButton value={t} className="shrink-0" />
              </div>
            ))}
          </div>
        </section>

        {/* tools */}
        <section aria-labelledby="tools">
          <h2 id="tools" className="text-xl font-bold">What your agent can do</h2>
          <p className="mb-4 mt-1 text-sm text-dim">The tools AiStack gives your agent. All of them only read the catalog.</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TOOLS.map(({ name, icon: I, desc, example }) => (
              <div key={name} className="rounded-xl border border-line bg-surface p-4">
                <div className="flex items-center gap-2">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                    <I className="size-4" />
                  </span>
                  <code className="font-mono text-sm font-semibold">{name}</code>
                </div>
                <p className="mt-2.5 text-sm text-dim">{desc}</p>
                <code className="mt-3 block truncate rounded-md bg-surface-2 px-2 py-1 font-mono text-[11px] text-subtle">{example}</code>
              </div>
            ))}
          </div>
        </section>

        {/* other ways */}
        <section aria-labelledby="other" className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center gap-2 font-bold">
              <BookOpen className="size-4 text-brand" /> What llms.txt contains
            </div>
            <p className="mt-2 text-sm text-dim">Our usage policy for AI systems and the MCP command — not the catalog. Without MCP, install components directly with the shadcn command next door.</p>
            <a href="/llms.txt" className="mt-3 inline-block font-mono text-sm text-brand hover:underline">{SITE.url}/llms.txt</a>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center gap-2 font-bold">
              <Package className="size-4 text-brand" /> Install components directly
            </div>
            <p className="mt-2 mb-3 text-sm text-dim">Every component is a shadcn registry item, no setup needed:</p>
            <CodeBlock code={`npx shadcn@latest add ${SITE.url}/r/approval-card.json`} />
          </div>
        </section>

        {/* faq */}
        <section aria-labelledby="faq">
          <h2 id="faq" className="flex items-center gap-2 text-xl font-bold">
            <CircleHelp className="size-5 text-brand" /> Troubleshooting
          </h2>
          <div className="mt-4 divide-y divide-line rounded-2xl border border-line bg-surface">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold">
                  {q}
                  <span className="text-lg text-subtle transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-sm text-dim">{a}</p>
              </details>
            ))}
          </div>
          <p className="mt-4 text-sm text-dim">
            Still stuck? Browse everything in the <Link href="/components" className="text-brand hover:underline">catalog</Link> and install by hand.
          </p>
        </section>
      </div>
    </PageShell>
  );
}
