/**
 * Seed a local Postgres database with sample users, likes, saves and events.
 * Safe to run multiple times (idempotent) and refuses non-local DATABASE_URL
 * values unless --allow-remote is passed.
 *
 * Usage:
 *   pnpm db:seed
 */
import { Pool } from "pg";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

const SEED_USERS = [
  { id: "seed-user-maya", name: "Maya Chen", email: "maya@example.com", role: "user" },
  { id: "seed-user-sam", name: "Sam Patel", email: "sam@example.com", role: "user" },
  { id: "seed-user-admin", name: "Local Admin", email: "admin@example.com", role: "admin" },
] as const;

const SEED_LIKES: readonly [userId: string, kind: string, slug: string][] = [
  ["seed-user-maya", "components", "thinking-dots"],
  ["seed-user-maya", "components", "approval-card"],
  ["seed-user-maya", "prompts", "build-component-from-description"],
  ["seed-user-sam", "components", "thinking-dots"],
  ["seed-user-sam", "components", "token-meter"],
  ["seed-user-sam", "agents", "frontend-designer"],
  ["seed-user-admin", "components", "approval-card"],
  ["seed-user-admin", "rules", "ai-agent-specialist"],
];

const SEED_SAVES: readonly [userId: string, kind: string, slug: string][] = [
  ["seed-user-maya", "components", "approval-card"],
  ["seed-user-maya", "prompts", "root-cause-first"],
  ["seed-user-maya", "rules", "ai-agent-specialist"],
  ["seed-user-sam", "prompts", "review-diff"],
  ["seed-user-sam", "agents", "content-writer"],
  ["seed-user-admin", "rules", "android-jetpack-compose"],
];

const SEED_EVENTS: readonly [userId: string, kind: string, slug: string, type: "view" | "copy"][] = [
  ["seed-user-maya", "components", "thinking-dots", "view"],
  ["seed-user-maya", "components", "thinking-dots", "copy"],
  ["seed-user-maya", "prompts", "build-component-from-description", "view"],
  ["seed-user-sam", "components", "approval-card", "view"],
  ["seed-user-sam", "components", "token-meter", "copy"],
  ["seed-user-sam", "agents", "frontend-designer", "view"],
  ["seed-user-admin", "rules", "ai-agent-specialist", "view"],
];

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  console.error(
    "seed: DATABASE_URL is not set. Add DATABASE_URL=postgresql://aistack:aistack@127.0.0.1:5432/aistack to .env.local (or pass it in the environment).",
  );
  process.exit(1);
}

let hostname: string;
try {
  hostname = new URL(connectionString).hostname;
} catch {
  console.error("seed: DATABASE_URL is not a valid URL.");
  process.exit(1);
}

const allowRemote = process.argv.slice(2).includes("--allow-remote");
if (!LOCAL_HOSTS.has(hostname) && !allowRemote) {
  console.error(
    `seed: refusing to seed non-local host "${hostname}". Pass --allow-remote only if you are sure this is a disposable database.`,
  );
  process.exit(1);
}

const pool = new Pool({ connectionString, max: 1 });
const client = await pool.connect();

try {
  await client.query("begin");

  let usersAdded = 0;
  for (const user of SEED_USERS) {
    const res = await client.query(
      `insert into "user" ("id", "name", "email", "emailVerified", "role", "banned")
       values ($1, $2, $3, true, $4, false)
       on conflict ("email") do nothing`,
      [user.id, user.name, user.email, user.role],
    );
    usersAdded += res.rowCount ?? 0;
  }

  let likesAdded = 0;
  for (const [userId, kind, slug] of SEED_LIKES) {
    const res = await client.query(
      `insert into "item_like" ("user_id", "kind", "slug")
       select $1, $2, $3
       where exists (select 1 from "user" where "id" = $1)
       on conflict ("user_id", "kind", "slug") do nothing`,
      [userId, kind, slug],
    );
    likesAdded += res.rowCount ?? 0;
  }

  let savesAdded = 0;
  for (const [userId, kind, slug] of SEED_SAVES) {
    const res = await client.query(
      `insert into "saved_item" ("user_id", "kind", "slug")
       select $1, $2, $3
       where exists (select 1 from "user" where "id" = $1)
       on conflict ("user_id", "kind", "slug") do nothing`,
      [userId, kind, slug],
    );
    savesAdded += res.rowCount ?? 0;
  }

  let eventsAdded = 0;
  for (const [userId, kind, slug, type] of SEED_EVENTS) {
    const res = await client.query(
      `insert into "item_event" ("user_id", "kind", "slug", "type")
       select $1, $2, $3, $4
       where exists (select 1 from "user" where "id" = $1)
         and not exists (
           select 1 from "item_event"
           where "user_id" = $1 and "kind" = $2 and "slug" = $3 and "type" = $4
         )`,
      [userId, kind, slug, type],
    );
    eventsAdded += res.rowCount ?? 0;
  }

  await client.query("commit");
  console.log(
    `seed: done (+${usersAdded} users, +${likesAdded} likes, +${savesAdded} saves, +${eventsAdded} events).`,
  );
} catch (err) {
  await client.query("rollback").catch(() => {});
  throw err;
} finally {
  client.release();
  await pool.end();
}
