# AiStack

**The UI stack your AI agent can actually use.** A catalog of 7,400+ items: React components, copy-ready prompts, subagents and agent rules, sorted into clear categories. Every item installs with one command, and agents can search and install everything through AiStack's own MCP server.

**[Live site](https://aistack-eight.vercel.app)** · **[Good first issues](https://github.com/Sandipxg/aistack/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)** · **[Contributing guide](CONTRIBUTING.md)**

[![CI](https://github.com/Sandipxg/aistack/actions/workflows/ci.yml/badge.svg)](https://github.com/Sandipxg/aistack/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=flat-square)](CONTRIBUTING.md)

**New here?** You can run the site without any keys or database: see [CONTRIBUTING.md](CONTRIBUTING.md).

## What's inside

| Kind | Items | Notes |
|---|---|---|
| Components | 3,273 | 936 React components with live previews, docs and our own shadcn registry (including charts, dashboards, app blocks and AI agent UI); 2,337 pure HTML/CSS elements and page sections |
| Prompts | 1,955 | Coding prompts, slash commands, reusable thinking patterns and a large general library (writing, business, education, ...) |
| Subagents | 570 | Claude Code agent files for `.claude/agents/` |
| Agent Rules | 704 | CLAUDE.md / AGENTS.md style rules, Cursor rules and Copilot instructions by stack |

Categories for every kind live in `src/content/taxonomy.ts`.

## Accounts and data

- **Sign-in:** Better Auth with Google and GitHub only (`src/lib/auth.ts`). The website requires sign-in; `src/proxy.ts` sends signed-out visitors to `/login`. Public: the landing page, `/login`, the auth API, and machine endpoints used by installs and agents (`/api/mcp`, `/r/*`, `/raw/*`, `/preview/*`, `/og/*`, `/llms.txt`). Link-preview crawlers can read item pages so shared links unfurl.
- **Database:** Neon Postgres. Tables are in `db/schema.sql` (Better Auth tables, `saved_item`, `item_like`). Saves and likes use Orchid ORM (`src/lib/db.ts`) through `/api/saves` and `/api/likes`; `/api/me` returns the user's own, `/api/engagement` the real totals shown on cards (hidden while zero).
- **Environment:** see `.env.example`. On Vercel: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID/SECRET`, `GITHUB_CLIENT_ID/SECRET`, `ADMIN_EMAIL`, `ADMIN_PIN`.

## Admin panel

`/admin` is a separate dashboard for running the site. Only accounts with the `admin` role can open it; everyone else gets a 404.

| Page | What it does |
|---|---|
| Overview | Users, weekly active people, item views and copies, a 30-day trend chart, top items, newest users |
| Resources | Every item as the same card visitors see, with its live preview. Filter (live, hidden, edited, added, featured), hide, show or delete from the card or in bulk, quick-edit title, summary, category, tags and featured flag, see where an item was imported from |
| Add resource | Publish a prompt, subagent, rule set or HTML/CSS element (with live preview) without a deploy, or save it as a draft |
| Users | Search, filter (active, admins, banned, Google or GitHub) and sort users; ban with reason and length, sign out everywhere, end one session, delete an account, export a person's data as JSON |
| Activity | Feed of views, copies, likes, saves and sign-ups for 24h, 7d, 30d or 90d, with top items |
| Data | Table sizes, CSV exports (users, resources, likes, saves, activity, audit log), deleting old activity, cleaning up expired sessions |
| Audit log | Every change made in the panel, with who made it |

How it works:

- Repo content stays the source of truth. Admin changes live in Postgres (`resource_override` for hide, feature and re-word; `custom_resource` for added items) and are merged in `src/content/catalog.ts`. That data is cached under the `catalog` tag, and each admin action calls `updateTag("catalog")` and then reloads the affected pages, so changes reach every page, search, the MCP server and the install URLs within seconds.
- React components still ship through the repo's registry, since they need a build. Added components are HTML/CSS elements.
- Item views and copies by signed-in people are recorded in `item_event` (one per person, item and type every 30 minutes) by `src/components/item-tracker.tsx` and `/api/track`.
- Roles, bans and sessions use the Better Auth admin plugin. To make the first admin, run this once in the database (the user id is in the `user` table):

```sql
update "user" set "role" = 'admin' where id = '<user id>';
```

There is one admin account; the panel has no way to promote others. After signing in, the panel also asks for a PIN (env `ADMIN_PIN`, set on Vercel as a sensitive variable). A correct PIN unlocks it for 12 hours on that browser; five wrong tries lock it for 15 minutes. The panel stays locked when `ADMIN_PIN` is not set. The admin plugin's own web API (`/api/auth/admin/*`) is switched off, because it checks only the session and not the PIN.

## Run it

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

Open `/login` and click **Continue without signing in (development only)**. This works only in `pnpm dev` and only without a `DATABASE_URL`; the live site always requires sign-in.

Other scripts: `pnpm build`, `pnpm lint`, `pnpm typecheck`. Set `NEXT_PUBLIC_SITE_URL` to the public URL in production; install commands and the MCP URL are built from it.

Stack: Next.js 16 (App Router, Cache Components), React 19, TypeScript (strict), Tailwind CSS 4, shadcn/ui, motion, lucide-react, Zod. Only list pages, category pages and featured items are built ahead (about 240 pages, ~1 minute); every other item page, raw file and registry JSON is rendered on its first request and then served from the cache until the next deploy.

## For agents

- **MCP server**: `POST /api/mcp` (Streamable HTTP, JSON responses). Tools: `search`, `list_categories`, `list_resources`, `get_resource`, `get_install_command`, `get_prompt`.
  ```bash
  claude mcp add --transport http aistack https://<your-domain>/api/mcp
  ```
  Requests must use JSON-RPC 2.0. Batches accept 1–20 messages; empty or oversized batches and invalid request envelopes return `-32600`. Unknown or missing tool names return `-32602`; argument validation and other tool-level errors for known tools remain `isError: true` results. Run the offline protocol regression tests with `node --test src/lib/mcp.test.mjs`.
- **shadcn registry** for AiStack components: `npx shadcn@latest add https://<your-domain>/r/<name>.json`
- **llms.txt**: `/llms.txt` states the usage policy for AI systems (no scraping, no training) and how agents may connect.

## Project structure

```
src/
  content/
    taxonomy.ts          kinds, categories and sources (edit this to add a category)
    components.ts, prompts.ts, agents.ts, rules.ts
                         hand-written items + loaders for imported packs
    data/<kind>/<pack>.json   imported packs (one file per pack)
    docs/<slug>.md       component docs
    packs.generated.ts   generated: imports every pack JSON
  registry/
    aistack/<pack>/<slug>.tsx  component sources (served by /r/<slug>.json)
    demos/<pack>/<slug>.tsx    one live demo per component (lazy-loaded)
    generated.ts, demo-loaders.generated.ts   generated
  components/ui/         shadcn/ui base components used by the catalog
  app/                   pages, /api/mcp, /r, /raw/*, /llms.txt, /search-index.json
  lib/mcp.ts             the MCP server
scripts/build-registry.mts   build step: sources, docs, demos, packs, CSS, THIRD_PARTY_NOTICES.md
third-party/<pack>.LICENSE.txt  upstream license of each imported pack
docs/IMPORT_SPEC.md      how to import a new pack
```

## Adding content

- **A whole pack:** follow [docs/IMPORT_SPEC.md](docs/IMPORT_SPEC.md). Drop the JSON in `src/content/data/<kind>/`, sources and demos in `src/registry/`, the license in `third-party/`, then run `pnpm registry` (or `pnpm dev`).
- **Single prompt by hand:** add an entry in `src/content/prompts.ts`.
- **New category:** add it to `KINDS` in `src/content/taxonomy.ts` first.

## License and content protection

- **Code:** MIT ([LICENSE](LICENSE)).
- **Name, logo, catalog and site content:** reserved ([NOTICE](NOTICE), and the live site's `/terms`).
- **Third-party code:** keeps its own license ([THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), generated from `third-party/`); a short header in each copied file.
- **Anti-scraping:** the site requires sign-in; signed-out visitors and bots only get a public teaser per item (`/p/...`, no code). Install endpoints and the MCP server are rate limited per IP in `src/proxy.ts`, the MCP server caps bulk listing, and `llms.txt` is a usage policy rather than a catalog dump.
- **AI training opt-out:** `robots.txt` blocks known AI crawlers, plus `ai.txt`, `/.well-known/tdmrep.json`, `X-Robots-Tag: noai` and `tdm-reservation` headers, and the Terms of Use.
- **Security:** see [SECURITY.md](SECURITY.md).

**Tracking where items came from.** Every imported item has an `origin` field in its pack JSON (`repo`, `path`, upstream `name`, `commit`, `license`, and a `match` confidence). It is never shown on the site. The build also writes `docs/origins.csv` with one row per item, for reviews and license checks. `scripts/maintenance/match-origins.py` rebuilds these records from local clones of the upstream repos.

## Known gaps

- Categories and summaries of imported prompts and rules were assigned by keyword rules; some will be in the wrong category.
- A few component previews are taller than the preview box and scroll inside it.


- Unknown URLs render the 404 page but return HTTP 200, because pages stream with Cache Components on.
- MCP install commands and tool names for third-party servers were taken from their public docs and should be re-checked before launch.
