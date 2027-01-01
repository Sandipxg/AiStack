import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Check } from "lucide-react";
import { Logo, LogoMark } from "@/components/logo";
import { SignInButtons } from "@/components/sign-in-buttons";
import { DEV_PREVIEW } from "@/lib/dev-preview";
import { catalogCountLabel } from "@/content";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage() {
  const catalogCount = await catalogCountLabel();
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#1d4ed8] via-[#4f46e5] to-[#7c3aed] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="absolute inset-0 [background-image:radial-gradient(rgba(255,255,255,.16)_1px,transparent_1px)] [background-size:22px_22px] opacity-50" />
        <div className="relative flex items-center gap-2 text-xl font-extrabold">
          <LogoMark className="size-9" /> AiStack
        </div>
        <div className="relative">
          <h2 className="max-w-md text-4xl font-black leading-tight tracking-tight">The UI stack your AI agent can actually use.</h2>
          <ul className="mt-8 space-y-3 text-white/85">
            {[`${catalogCount} components, prompts, subagents and rules`, "Live previews on every card", "Save favourites and share them with your team", "Install with one command, or let your agent do it"].map(
              (t) => (
                <li key={t} className="flex items-center gap-3">
                  <span className="flex size-6 items-center justify-center rounded-full bg-white/15">
                    <Check className="size-3.5" />
                  </span>
                  {t}
                </li>
              ),
            )}
          </ul>
        </div>
        <p className="relative text-sm text-white/60">Free forever. No credit card.</p>
      </aside>

      <main id="main" className="flex items-center justify-center bg-bg px-4 py-16">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <Logo href="/" />
          </div>
          <h1 className="text-3xl font-black tracking-tight">Welcome to AiStack</h1>
          <p className="mt-2 text-dim">Sign in to browse, save and share everything in the catalog.</p>
          <div className="mt-8">
            <Suspense fallback={<div className="h-[108px]" />}>
              <SignInButtons />
            </Suspense>
            {DEV_PREVIEW && (
              <Link href="/home" className="mt-3 flex h-12 w-full items-center justify-center rounded-xl border border-dashed border-line text-sm font-semibold text-dim hover:text-fg">
                Continue without signing in (development only)
              </Link>
            )}
          </div>
          <p className="mt-8 text-xs leading-relaxed text-subtle">
            By continuing you agree to the{" "}
            <Link href="/terms" className="underline hover:text-fg">Terms of Use</Link>. We only read your name, email and avatar from your account, and never post on your
            behalf.
          </p>
        </div>
      </main>
    </div>
  );
}
