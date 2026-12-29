import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

// Exercise the actual HTTP handler and tool dispatch without a catalog or DB.
const fixtures = "data:text/javascript," + encodeURIComponent(`
  export const KINDS = [];
  export const allResources = async () => [];
  export const getKind = () => undefined;
  export const getResource = async () => undefined;
  export const primaryAction = () => ({ value: "" });
  export const withSite = (value) => value;
  export const search = async () => [];
`);
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/lib/mcp") return { url: new URL("./mcp.ts", import.meta.url).href, shortCircuit: true };
    if (specifier === "@/content") return { url: fixtures, shortCircuit: true };
    if (specifier === "@/lib/utils") return { url: "data:text/javascript,export const SITE = { url: 'http://localhost' };", shortCircuit: true };
    return nextResolve(specifier, context);
  },
});
const { POST } = await import("../app/api/mcp/route.ts");
hooks.deregister();

const rpc = (id, method, params) => ({ jsonrpc: "2.0", id, method, ...(params === undefined ? {} : { params }) });
async function send(value) {
  return POST(new Request("http://localhost/api/mcp", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(value),
  }));
}
async function error(value, code, id = null) {
  const response = await send(value);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.jsonrpc, "2.0");
  assert.equal(body.id, id);
  assert.equal(body.error.code, code);
  return body.error;
}

test("empty batch returns a single Invalid Request response", async () => { await error([], -32600); });
test("oversized batch is rejected as a whole; 20 messages still work", async () => {
  const batch = Array.from({ length: 20 }, (_, i) => rpc(i, "ping"));
  const response = await send(batch);
  assert.deepEqual(await response.json(), batch.map(({ id }) => ({ jsonrpc: "2.0", id, result: {} })));
  assert.match((await error([...batch, rpc(20, "ping")], -32600)).message, /20/);
});
test("invalid request envelope is not dispatched or mistaken for a notification", async () => {
  for (const request of [{ id: 1, method: "ping" }, { jsonrpc: "1.0", id: 1, method: "ping" }, { jsonrpc: "2.0", method: 123 }, rpc({}, "ping"), null, 42]) {
    await error(request, -32600);
  }
});
test("unknown, missing, and non-string tool names return Invalid params", async () => {
  for (const params of [undefined, {}, { name: "" }, { name: 12 }, { name: "unknown" }]) {
    await error(rpc("a", "tools/call", params), -32602, "a");
  }
});
test("known tool argument validation remains a tool error result", async () => {
  const response = await send(rpc(1, "tools/call", { name: "search", arguments: {} }));
  const body = await response.json();
  assert.equal(body.result.isError, true);
  assert.match(body.result.content[0].text, /Invalid arguments/);
});
test("valid requests and notifications preserve behavior including mixed batches", async () => {
  const list = await (await send(rpc(7, "tools/list"))).json();
  assert.equal(list.result.tools.length, 6);
  const result = await (await send(rpc(8, "tools/call", { name: "search", arguments: { query: "test" } }))).json();
  assert.deepEqual(result.result.structuredContent.result, []);
  const notice = { jsonrpc: "2.0", method: "notifications/initialized" };
  for (const value of [notice, [notice, notice]]) {
    const response = await send(value);
    assert.equal(response.status, 202);
    assert.equal(await response.text(), "");
  }
  const response = await send([notice, rpc(0, "ping"), { method: "ping" }, rpc("x", "unknown")]);
  const body = await response.json();
  assert.deepEqual(body.map((entry) => [entry.id, entry.error?.code ?? entry.result]), [[0, {}], [null, -32600], ["x", -32601]]);
});
test("invalid JSON keeps parse error and HTTP 400", async () => {
  const response = await POST(new Request("http://localhost/api/mcp", { method: "POST", body: "{" }));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, -32700);
});
