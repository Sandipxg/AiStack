import { test } from "node:test";
import assert from "node:assert/strict";
import { readBrowserFilters, writeBrowserFilters } from "./resource-browser-params.ts";

test("defaults and unknown values are ignored", () => {
  assert.deepEqual(readBrowserFilters(new URLSearchParams("source=unknown&sort=bad"), ["aistack"], false),
    { filter: "", source: "all", sort: "featured" });
  assert.equal(readBrowserFilters(new URLSearchParams("sort=relevance"), [], false).sort, "featured");
  assert.equal(readBrowserFilters(new URLSearchParams(), [], true).sort, "relevance");
});

test("filters round-trip with encoding and retain unrelated parameters and hash", () => {
  const url = new URL("https://example.com/search?q=hello&kind=components#results");
  const filters = { filter: "a & b", source: "aistack", sort: "az" };
  const href = writeBrowserFilters(url, filters, true);
  const restored = new URL(href, url);
  assert.deepEqual(readBrowserFilters(restored.searchParams, ["aistack"], true), filters);
  assert.equal(restored.searchParams.get("q"), "hello");
  assert.equal(restored.searchParams.get("kind"), "components");
  assert.equal(restored.hash, "#results");
  assert.equal(writeBrowserFilters(restored, { filter: "", source: "all", sort: "relevance" }, true),
    "/search?q=hello&kind=components#results");
});

test("source must be available on this list", () => {
  assert.equal(readBrowserFilters(new URLSearchParams("source=shadcn"), ["aistack"], false).source, "all");
  assert.equal(readBrowserFilters(new URLSearchParams("source=shadcn"), ["aistack", "shadcn"], false).source, "shadcn");
});
