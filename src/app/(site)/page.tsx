import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Blocks, Bot, Check, MousePointerClick, ScrollText, Search, Sparkles, Terminal, Zap } from "lucide-react";
import { KINDS, catalogCountLabel, kindCounts } from "@/content";
import { Logo, LogoMark } from "@/components/logo";
import { NavAuth } from "@/components/landing/nav-auth";
import { Stage } from "@/components/landing/stage";
import { TerminalDemo } from "@/components/landing/terminal-demo";
import { ThemeToggle } from "@/components/theme-toggle";
import { jsonLd, ORGANIZATION } from "@/lib/seo";
import { SITE } from "@/lib/utils";

const landingDescription = (count: string) =>
  `${count} items: React components with live previews, copy-ready prompts, subagents and agent rules. Install with one command, or let your agent do it through MCP.`;

export async function generateMetadata(): Promise<Metadata> {
  const catalogCount = await catalogCountLabel();
  return {
    alternates: { canonical: "/" },
    title: { absolute: "AiStack: the UI stack your AI agent can actually use" },
    description: landingDescription(catalogCount),
  };
}

const fmt = (n: number) => n.toLocaleString("en-US");

const FAQ = [
  ["Is AiStack free?", "Yes. Browsing, copying and installing everything is free. You only need an account so we can keep your saved items."],
  ["Why do I need to sign in?", "Sign-in (Google or GitHub, one click) gives you a Saved list that follows you across devices. We never post anything for you."],
  ["Can I use the components in commercial projects?", "Yes. Everything installs as source code you own and is MIT or similarly licensed. Edit it however you like."],
  ["How does my agent install things?", "Add the AiStack MCP server to Claude Code, Cursor, Codex or VS Code. Your agent can then search the catalog and run the exact install command for you."],
  ["What are subagents and rules?", "Subagents are specialist agents you delegate work to. Rules are project instructions like CLAUDE.md or Cursor rules."],
];

export default async function LandingPage() {
  const catalogCount = await catalogCountLabel();
  const totals = await kindCounts();
  const count = (k: keyof typeof totals) => totals[k];
  const stats = [
    { n: count("components"), label: "Components", sub: "with live previews" },
    { n: count("prompts"), label: "Prompts", sub: "ready to copy" },
    { n: count("agents"), label: "Subagents", sub: "for .claude/agents" },
    { n: count("rules"), label: "Agent rules", sub: "CLAUDE.md, Cursor, Copilot" },
  ];

  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      { ...ORGANIZATION, "@id": `${SITE.url}#org` },
      { "@type": "WebSite", "@id": `${SITE.url}#site`, name: "AiStack", url: SITE.url, publisher: { "@id": `${SITE.url}#org` }, inLanguage: "en" },
      {
        "@type": "SoftwareApplication",
        name: "AiStack",
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Web",
        url: SITE.url,
        description: landingDescription(catalogCount),
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        publisher: { "@id": `${SITE.url}#org` },
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      },
    ],
  };

  return (
    <div className="relative overflow-x-clip bg-bg">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />
      {/* ---------- nav ---------- */}
      <header className="sticky top-0 z-40 border-b border-transparent bg-bg/70 backdrop-blur-md supports-[backdrop-filter]:bg-bg/60">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
          <Logo href="/" />
          <nav className="hidden items-center gap-6 text-sm text-dim md:flex">
            <a href="#product" className="hover:text-fg">Product</a>
            <a href="#agents" className="hover:text-fg">For agents</a>
            <a href="#how" className="hover:text-fg">How it works</a>
            <a href="#faq" className="hover:text-fg">FAQ</a>
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <ThemeToggle />
            <NavAuth />
          </div>
        </div>
      </header>

      <main id="main">
        {/* ---------- hero ---------- */}
        <section className="relative">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute left-1/2 top-[-10%] h-[620px] w-[1100px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(124,58,237,.22),transparent)] blur-2xl" />
            <div className="absolute left-[10%] top-[30%] h-[380px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(59,130,246,.18),transparent)] blur-2xl" />
            <div className="absolute inset-0 [background-image:linear-gradient(to_right,var(--line)_1px,transparent_1px),linear-gradient(to_bottom,var(--line)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)] opacity-60" />
          </div>

          <div className="mx-auto max-w-6xl px-4 pb-10 pt-16 text-center sm:pt-24">
            <a
              href="#agents"
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-3 py-1 text-xs font-medium text-dim shadow-sm backdrop-blur transition hover:border-brand hover:text-fg"
            >
              <span className="rounded-full bg-gradient-to-r from-[#3b82f6] to-[#7c3aed] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">New</span>
              Your agent can now install from AiStack over MCP
              <ArrowRight className="size-3.5" />
            </a>
            <h1 className="mx-auto mt-6 max-w-4xl text-balance text-5xl font-black leading-[1.02] tracking-tight sm:text-7xl">
              The UI stack your{" "}
              <span className="bg-gradient-to-r from-[#3b82f6] via-[#6366f1] to-[#a855f7] bg-clip-text text-transparent">AI agent</span> can actually use.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-dim sm:text-xl">
              {fmt(stats.reduce((a, s) => a + s.n, 0))} components, prompts, subagents and rules. See every one live, install it with one command,
              or let your agent do it for you.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/login"
                className="group inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-[#3b82f6] to-[#7c3aed] px-6 text-base font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:shadow-violet-500/40"
              >
                Start building free <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
              </Link>
              <a href="#how" className="inline-flex h-12 items-center rounded-xl border border-line bg-surface px-6 text-base font-semibold transition hover:border-subtle">
                See how it works
              </a>
            </div>
            <p className="mt-4 text-xs text-subtle">Free forever · Sign in with Google or GitHub</p>
          </div>

          {/* live product window */}
          <div className="mx-auto max-w-6xl px-4 pb-20">
            <div className="rounded-[22px] border border-line bg-surface/70 p-2 shadow-[0_30px_80px_-30px_rgba(76,29,149,.45)] backdrop-blur">
              <div className="overflow-hidden rounded-2xl border border-line bg-bg">
                <div className="flex items-center gap-2 border-b border-line bg-surface px-4 py-2.5">
                  <span className="size-2.5 rounded-full bg-[#ff5f57]" />
                  <span className="size-2.5 rounded-full bg-[#febc2e]" />
                  <span className="size-2.5 rounded-full bg-[#28c840]" />
                  <div className="mx-auto flex h-7 w-full max-w-sm items-center gap-2 rounded-lg border border-line bg-bg px-3 text-xs text-subtle">
                    <Search className="size-3.5" /> approval card
                  </div>
                </div>
                <div className="grid gap-2 p-2 md:grid-cols-6 md:grid-rows-[230px_230px]">
                  <ShowcaseTile id="approval-card" label="Approval Card" className="md:col-span-3" />
                  <ShowcaseTile id="tool-call-card" label="Tool Call Card" className="md:col-span-3" />
                  <ShowcaseTile id="token-meter" label="Token Meter" className="md:col-span-2" />
                  <ShowcaseTile id="gradient-flow-text" label="Gradient Flow Text" className="md:col-span-2" />
                  <ShowcaseTile id="icon-dock" label="Icon Dock" className="md:col-span-2" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- stats ---------- */}
        <section className="border-y border-line bg-surface">
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-px bg-line sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="bg-surface px-4 py-7 text-center">
                <div className="text-3xl font-black tracking-tight sm:text-4xl">{fmt(s.n)}</div>
                <div className="mt-1 text-sm font-semibold">{s.label}</div>
                <div className="text-xs text-subtle">{s.sub}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ---------- product bento ---------- */}
        <section id="product" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-24">
          <SectionHeading eyebrow="One place for your whole stack" title="Everything you and your agent reach for, in one catalog." />
          <div className="mt-12 grid gap-4 md:grid-cols-6">
            <BentoCard
              className="md:col-span-4"
              icon={<Blocks className="size-5" />}
              title={`${fmt(count("components"))} components you can see before you install`}
              body="Agent UI, AI chat, text effects, backgrounds, buttons, cards and full sections. Every card plays the real component, so you pick by eye, not by name."
            >
              <div className="grid h-56 grid-cols-2 gap-2">
                <Stage id="infinite-marquee" className="rounded-xl border border-line bg-bg" />
                <Stage id="thinking-loader" className="rounded-xl border border-line bg-bg" />
              </div>
            </BentoCard>
            <BentoCard
              className="md:col-span-2"
              icon={<Terminal className="size-5" />}
              title={`${fmt(count("prompts"))} copy-ready prompts`}
              body="Battle-tested prompts for building UI, refactoring, debugging, reviews and more, with {{placeholders}} to fill in."
            >
              <Snippet label="prompt.md">
                {"Find the root cause before fixing.\n1. Reproduce it with a failing test.\n2. Explain the cause at file:line.\n3. Apply the smallest fix…"}
              </Snippet>
            </BentoCard>
            <BentoCard
              className="md:col-span-3"
              icon={<Bot className="size-5" />}
              title={`${fmt(count("agents"))} subagents`}
              body="Specialists for code review, security, data, DevOps and every major language. Delegate, don't prompt."
            >
              <Snippet label="code-reviewer.md">{"---\nname: code-reviewer\ndescription: Reviews diffs for bugs,\n  security and clarity…\n---"}</Snippet>
            </BentoCard>
            <BentoCard
              className="md:col-span-3"
              icon={<ScrollText className="size-5" />}
              title={`${fmt(count("rules"))} agent rules`}
              body="CLAUDE.md, Cursor rules and Copilot instructions for Next.js, Python, Go, mobile and more."
            >
              <Snippet label="CLAUDE.md">{"# Next.js 15 + Tailwind\n- Server Components by default\n- Use the App Router\n- Validate input with Zod…"}</Snippet>
            </BentoCard>
          </div>
        </section>

        {/* ---------- for agents ---------- */}
        <section id="agents" className="relative scroll-mt-20 overflow-hidden border-y border-line bg-[#09090d] py-24 text-white">
          <div aria-hidden className="pointer-events-none absolute -right-40 top-0 h-[500px] w-[700px] rounded-full bg-[radial-gradient(closest-side,rgba(124,58,237,.35),transparent)] blur-2xl" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 lg:grid-cols-[1fr_1.15fr]">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-violet-300">Built for agents</p>
              <h2 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">Ask for it. Your agent installs it.</h2>
              <p className="mt-4 text-lg text-white/70">
                Connect AiStack once with MCP. Claude Code, Cursor, Codex or VS Code can then search the whole catalog and run the exact install command, in your
                project, wired to your code.
              </p>
              <ul className="mt-8 space-y-3">
                {["One line to connect, no API key", "Search, preview and install from chat", "Works with every shadcn-compatible project"].map((t) => (
                  <li key={t} className="flex items-center gap-3 text-white/85">
                    <span className="flex size-6 items-center justify-center rounded-full bg-white/10">
                      <Check className="size-3.5" />
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <TerminalDemo />
          </div>
        </section>

        {/* ---------- how it works ---------- */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-24">
          <SectionHeading eyebrow="How it works" title="From idea to installed in under a minute." />
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              { icon: <Search className="size-5" />, title: "Find", body: `Search ${catalogCount} items or start from a curated collection like "Build an AI chat interface".` },
              { icon: <MousePointerClick className="size-5" />, title: "Preview", body: "Every component runs live on its card. Prompts, subagents and rules show what is inside before you open them." },
              { icon: <Zap className="size-5" />, title: "Install", body: "Copy one command, or ask your agent. Save favourites and share them with a link that unfurls beautifully." },
            ].map((s, i) => (
              <div key={s.title} className="relative rounded-2xl border border-line bg-surface p-6">
                <span className="absolute right-5 top-4 text-6xl font-black text-fg/5">{i + 1}</span>
                <span className="flex size-11 items-center justify-center rounded-xl bg-brand-soft text-brand">{s.icon}</span>
                <h3 className="mt-4 text-lg font-bold">{s.title}</h3>
                <p className="mt-1.5 text-sm text-dim">{s.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-16 text-center">
            <p className="text-sm font-medium text-subtle">Works with the tools you already use</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-lg font-bold text-dim">
              {["Claude Code", "Cursor", "Codex", "VS Code", "Windsurf", "v0"].map((n) => (
                <span key={n}>{n}</span>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- categories marquee ---------- */}
        <section aria-label="Categories" className="relative overflow-hidden border-y border-line bg-surface py-6 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
          <div className="flex w-max animate-[aistack-scroll_50s_linear_infinite] gap-3 motion-reduce:animate-none">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex gap-3" aria-hidden={dup === 1}>
                {KINDS.flatMap((k) => k.categories).map((c) => (
                  <span key={`${dup}-${c.id}-${c.name}`} className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-line bg-bg px-4 py-2 text-sm font-medium">
                    <Sparkles className="size-3.5 text-brand" /> {c.name}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <style>{`@keyframes aistack-scroll { to { transform: translateX(-50%) } }`}</style>
        </section>

        {/* ---------- faq ---------- */}
        <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-24">
          <SectionHeading eyebrow="FAQ" title="Questions, answered." />
          <div className="mt-10 divide-y divide-line rounded-2xl border border-line bg-surface">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {q}
                  <span className="text-xl text-subtle transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-dim">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* ---------- final cta ---------- */}
        <section className="mx-auto max-w-6xl px-4 pb-24">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1d4ed8] via-[#4f46e5] to-[#7c3aed] px-6 py-16 text-center text-white sm:px-12">
            <div aria-hidden className="absolute inset-0 [background-image:radial-gradient(rgba(255,255,255,.18)_1px,transparent_1px)] [background-size:20px_20px] opacity-40" />
            <div className="relative">
              <LogoMark className="mx-auto size-12" />
              <h2 className="mx-auto mt-6 max-w-2xl text-4xl font-black tracking-tight sm:text-5xl">Give your agent a better stack today.</h2>
              <p className="mx-auto mt-4 max-w-xl text-lg text-white/80">Free, open and ready the moment you sign in.</p>
              <Link
                href="/login"
                className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-base font-semibold text-[#3730a3] shadow-lg transition hover:bg-white/90"
              >
                Start building free <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-dim sm:flex-row">
          <span className="flex items-center gap-2">
            <LogoMark className="size-5" /> © 2026 AiStack · The UI stack for AI agents
          </span>
          <nav className="flex gap-5">
            <a href="#product" className="hover:text-fg">Product</a>
            <a href="#faq" className="hover:text-fg">FAQ</a>
            <Link href="/terms" className="hover:text-fg">Terms</Link>
            <Link href="/login" className="hover:text-fg">Sign in</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-brand-text">{eyebrow}</p>
      <h2 className="mt-3 text-balance text-4xl font-black tracking-tight sm:text-5xl">{title}</h2>
    </div>
  );
}

function BentoCard({ className, icon, title, body, children }: { className?: string; icon: React.ReactNode; title: string; body: string; children: React.ReactNode }) {
  return (
    <div className={`flex flex-col overflow-hidden rounded-2xl border border-line bg-surface p-6 ${className ?? ""}`}>
      <span className="flex size-10 items-center justify-center rounded-xl bg-brand-soft text-brand">{icon}</span>
      <h3 className="mt-4 text-lg font-bold">{title}</h3>
      <p className="mt-1.5 text-sm text-dim">{body}</p>
      <div className="mt-5 flex-1">{children}</div>
    </div>
  );
}

function Snippet({ label, children }: { label: string; children: string }) {
  return (
    <div className="h-full overflow-hidden rounded-xl border border-line bg-bg">
      <div className="border-b border-line px-3 py-1.5 font-mono text-[11px] text-subtle">{label}</div>
      <pre className="whitespace-pre-wrap p-3 font-mono text-[12px] leading-relaxed text-dim">{children}</pre>
    </div>
  );
}

function ShowcaseTile({ id, label, className }: { id: string; label: string; className?: string }) {
  return (
    <div className={`group relative min-h-[220px] overflow-hidden rounded-xl border border-line bg-surface ${className ?? ""}`}>
      <Stage id={id} className="absolute inset-0" width={520} height={300} />
      <span className="pointer-events-none absolute bottom-2 left-2 rounded-md border border-line bg-surface/90 px-2 py-0.5 text-[11px] font-medium text-dim backdrop-blur">
        {label}
      </span>
    </div>
  );
}
