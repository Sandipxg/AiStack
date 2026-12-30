import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";

const proxySrc = readFileSync(resolve(process.cwd(), "src/proxy.ts"), "utf8");
const devPreviewSrc = readFileSync(resolve(process.cwd(), "src/lib/dev-preview.ts"), "utf8");

function loadDevPreview(env) {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevDbUrl = process.env.DATABASE_URL;
  process.env.NODE_ENV = env.NODE_ENV;
  if (env.DATABASE_URL === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = env.DATABASE_URL;
  try {
    const code = devPreviewSrc.replace(/export\s+const\s+DEV_PREVIEW\s*=/, "return");
    return new Function(code)();
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    if (prevDbUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = prevDbUrl;
  }
}

function loadProxy({ sessionCookie = null, isAdmin = false, devPreview = false } = {}) {
  const NextResponse = {
    next: (init) => ({ type: "next", status: 200, headers: new Headers(init?.headers) }),
    rewrite: (url) => ({ type: "rewrite", status: 200, url: String(url) }),
    redirect: (url) => ({ type: "redirect", status: 307, url: String(url) }),
    json: (body, init) => ({ type: "json", status: init?.status ?? 200, body }),
  };
  const NextResponseCtor = function (body, init) {
    return { type: "response", status: init?.status ?? 200, body, headers: new Headers(init?.headers) };
  };
  Object.assign(NextResponseCtor, NextResponse);

  const stripped = proxySrc
    .replace(/^import[\s\S]*?;\s*$/gm, "")
    .replace(/export\s+const\s+config\s*=[\s\S]*?;/, "")
    .replace(/export\s+async\s+function\s+proxy\s*\(request:\s*NextRequest\)/, "async function proxy(request)")
    .replace(/async\s+function\s+isAdmin\s*\(request:\s*NextRequest\)/, "async function isAdmin(request)")
    .replace(/function\s+limited\s*\(key:\s*string,\s*perMinute:\s*number\)/, "function limited(key, perMinute)")
    .replace(/:\s*\[prefix:\s*string,\s*perMinute:\s*number\]\[\]/, "")
    .replace(/new\s+Map<string,\s*number\[\]>\(\)/, "new Map()")
    .replace(/as\s+\{[\s\S]*?\}\s*\|\s*undefined/, "");

  const factory = new Function(
    "NextResponse",
    "getSessionCookie",
    "auth",
    "isAdminUser",
    "DEV_PREVIEW",
    `${stripped}\nreturn { proxy };`,
  );
  return factory(
    NextResponseCtor,
    () => sessionCookie,
    { api: { getSession: async () => (sessionCookie ? { user: { email: isAdmin ? "admin@test.dev" : "user@test.dev", role: isAdmin ? "admin" : "user" } } : null) } },
    () => isAdmin,
    devPreview,
  ).proxy;
}

function makeRequest(path, headers = {}) {
  const url = new URL(path, "https://aistack.example");
  return {
    url: url.toString(),
    nextUrl: url,
    headers: new Headers(headers),
  };
}

test("signed-out: public pages open", async () => {
  const proxy = loadProxy();
  for (const path of ["/", "/login", "/terms", "/robots.txt", "/sitemap.xml", "/llms.txt", "/ai.txt", "/api/auth/session", "/og/test", "/p/components/btn", "/.well-known/acme"]) {
    const res = await proxy(makeRequest(path));
    assert.equal(res.type, "next", `${path} should be public`);
  }
});

test("signed-out: item pages rewrite to public teaser", async () => {
  const proxy = loadProxy();
  for (const [path, expected] of [
    ["/components/button", "https://aistack.example/p/components/button"],
    ["/prompts/helper", "https://aistack.example/p/prompts/helper"],
    ["/agents/reviewer", "https://aistack.example/p/agents/reviewer"],
    ["/rules/strict", "https://aistack.example/p/rules/strict"],
  ]) {
    const res = await proxy(makeRequest(path));
    assert.equal(res.type, "rewrite");
    assert.equal(res.url, expected);
  }
});

test("signed-out: other pages redirect to /login with next param", async () => {
  const proxy = loadProxy();
  const res = await proxy(makeRequest("/welcome?tab=saved"));
  assert.equal(res.type, "redirect");
  assert.equal(res.url, "https://aistack.example/login?next=%2Fwelcome%3Ftab%3Dsaved");
  const adminRes = await proxy(makeRequest("/admin"));
  assert.equal(adminRes.type, "redirect");
  assert.equal(adminRes.url, "https://aistack.example/login?next=%2Fadmin");
});

test("signed-out: private data endpoints return 401", async () => {
  const proxy = loadProxy();
  for (const path of ["/api/private", "/raw/prompts/test", "/preview/item", "/search-index.json"]) {
    const res = await proxy(makeRequest(path));
    assert.equal(res.status, 401, `${path} should return 401`);
  }
});

test("signed-in normal user: /admin rewrites to /this-page-does-not-exist", async () => {
  const proxy = loadProxy({ sessionCookie: "session=abc", isAdmin: false });
  for (const path of ["/admin", "/admin/users"]) {
    const res = await proxy(makeRequest(path));
    assert.equal(res.type, "rewrite");
    assert.equal(res.url, "https://aistack.example/this-page-does-not-exist");
  }
});

test("rate limiting: returns 429 after per-minute limit on public machine endpoints", async () => {
  const proxy = loadProxy();
  const limits = [
    ["/api/mcp", 60, "10.0.0.1"],
    ["/r/button.json", 60, "10.0.0.2"],
    ["/raw/agents/test.md", 30, "10.0.0.3"],
    ["/raw/rules/test.md", 30, "10.0.0.4"],
  ];
  for (const [path, max, ip] of limits) {
    for (let i = 0; i < max; i++) {
      const res = await proxy(makeRequest(path, { "x-real-ip": ip }));
      assert.equal(res.status, 200, `${path} request ${i + 1} should succeed`);
    }
    const blocked = await proxy(makeRequest(path, { "x-real-ip": ip }));
    assert.equal(blocked.status, 429, `${path} should return 429 after ${max} requests`);
    assert.equal(blocked.headers.get("Retry-After"), "60");
  }
});

test("DEV_PREVIEW: false in production and when DATABASE_URL is set", () => {
  assert.equal(loadDevPreview({ NODE_ENV: "production", DATABASE_URL: undefined }), false);
  assert.equal(loadDevPreview({ NODE_ENV: "production", DATABASE_URL: "postgres://db" }), false);
  assert.equal(loadDevPreview({ NODE_ENV: "development", DATABASE_URL: "postgres://db" }), false);
  assert.equal(loadDevPreview({ NODE_ENV: "development", DATABASE_URL: undefined }), true);
});
