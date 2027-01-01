# Contributing to AiStack

Thanks for helping out! First-time contributors are welcome. This guide covers picking an issue, running the site and opening a pull request.

## 1. Pick an issue

1. Browse the open issues:
   - [`good first issue`](https://github.com/Sandipxg/aistack/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22): small and well-scoped, with the files to look at
   - [`difficulty: medium`](https://github.com/Sandipxg/aistack/issues?q=is%3Aissue+is%3Aopen+label%3A%22difficulty%3A+medium%22) once you've done one
   - [`help wanted`](https://github.com/Sandipxg/aistack/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22) for bigger challenges
2. **Comment `/assign` on the issue.** You're assigned automatically if it's free. `/unassign` gives it back. You can hold 2 open issues at a time.
3. Open a pull request within **7 days** (a draft is fine), or say in the issue that you need longer. You get a reminder after 7 days, and after 10 days without news the issue is free again.
4. Have an idea that isn't an issue yet? Open one first, so we can agree on it before you write code.

## 2. Run the site

You need Node 22.18 or newer and [pnpm](https://pnpm.io/installation). Fork the repository, then:

```bash
git clone https://github.com/YOUR_USERNAME/aistack.git
```

```bash
cd aistack && pnpm install && pnpm dev
```

Open http://localhost:3000/login and click **Continue without signing in (development only)**. No keys and no database needed.

Likes, saves and the admin panel don't work in this mode. To work on those with a local Postgres database (requires [Docker](https://www.docker.com/)):

1. Copy `.env.example` to `.env.local` and set:
   - `DATABASE_URL=postgresql://aistack:aistack@127.0.0.1:5432/aistack`
   - `BETTER_AUTH_SECRET` to a long random string
   - Google or GitHub OAuth keys (`GOOGLE_CLIENT_ID`/`SECRET` or `GITHUB_CLIENT_ID`/`SECRET`)
   - Optionally `ADMIN_EMAIL` (matching your OAuth email) and `ADMIN_PIN` to unlock `/admin`
2. Start Postgres (bound to `127.0.0.1:5432` only, with `db/schema.sql` loaded automatically on first start) and add sample users, likes, saves and activity:

```bash
pnpm db:up && pnpm db:seed
```

The seed script is safe to run multiple times and refuses non-local hosts. To reset the database and start fresh, run `docker compose down -v` and repeat step 2.

Seeded accounts populate engagement counts and `/admin` views (sign in uses Google/GitHub OAuth). To open `/admin` with your own account, sign in once and run:

```sql
update "user" set "role" = 'admin' where email = '<your OAuth email>';
```

## 3. Where things live

```text
aistack/
├── src/
│   ├── app/            pages and API routes
│   │   ├── (site)/     public pages: landing, sign-in, terms, item teasers
│   │   ├── (app)/      signed-in pages: home, lists, item pages, search, saved
│   │   ├── admin/      the admin panel
│   │   └── api/        likes, saves, sign-in, MCP server
│   ├── components/     the site's own UI (ui/ holds shadcn/ui base components)
│   ├── content/        the catalog: categories, item data and docs
│   ├── registry/       source and demos of the components people install
│   ├── lib/            sign-in, database, MCP and helpers
│   └── proxy.ts        who can open which page
├── db/schema.sql       database tables
├── docker-compose.yml  local Postgres for development
├── scripts/            build step and local database seed
├── third-party/        licences of imported content
└── docs/               import guide, and how the maintainer bot works
```

| I want to change… | Look in |
|---|---|
| How the site looks | `src/components/`, `src/app/globals.css` |
| A page | `src/app/(site)/` or `src/app/(app)/` |
| A category, or an item's text | `src/content/` |
| A component in the catalog | `src/registry/aistack/`, with its demo in `src/registry/demos/` |

**Don't edit generated files:** `*.generated.ts`, `src/registry/generated.ts`, `docs/origins.csv` and `THIRD_PARTY_NOTICES.md`. `pnpm dev` and `pnpm registry` write them; commit the result when it changes.

To add content, follow [docs/IMPORT_SPEC.md](docs/IMPORT_SPEC.md). Only import work whose licence allows copying and modification, and keep its licence.

## 4. Conventions

- **TypeScript** in strict mode; server components by default.
- **Styling:** Tailwind CSS with the theme colours (`bg-surface`, `text-dim`, `border-line`…), so light and dark mode both work.
- **Accessibility:** real buttons and links, keyboard support, labels on icon-only buttons, and respect for reduced motion.

## 5. Before you open a pull request

```bash
pnpm lint && pnpm typecheck && pnpm build
```

Then:

1. Create a branch off `main`: `git checkout -b fix/short-description`.
2. Use [Conventional Commits](https://www.conventionalcommits.org), e.g. `fix(search): keep the filter when typing`.
3. Keep the pull request to one issue, and write `Closes #123` in the description.
4. Add before and after screenshots for visual changes.

Every pull request gets an automatic first review, usually within an hour. Small, clean changes are merged once the checks pass; anything that touches sign-in, the API, the database, dependencies or licences waits for a maintainer. Being asked for changes is normal: push more commits to the same branch. [docs/BOT.md](docs/BOT.md) explains how this works.

## 6. Getting help

Stuck? Ask in the issue you're working on. For security problems, follow [SECURITY.md](SECURITY.md) instead of opening an issue.

By contributing you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md), and that your contributions are licensed under the MIT License (see [LICENSE](LICENSE)).
