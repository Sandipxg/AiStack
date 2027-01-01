import assert from "node:assert/strict";
import test from "node:test";
import { getSafeReturnPath } from "./safe-return-path.mjs";

const fallback = "/components/category/navigation";

test("accepts an internal listing path", () => {
  assert.equal(
    getSafeReturnPath("/components", fallback),
    "/components",
  );
});

test("preserves query parameters and hash", () => {
  assert.equal(
    getSafeReturnPath("/components?sort=newest&q=menu#results", fallback),
    "/components?sort=newest&q=menu#results",
  );
});

test("rejects an external URL", () => {
  assert.equal(
    getSafeReturnPath("https://example.com", fallback),
    fallback,
  );
});

test("rejects protocol-relative URLs", () => {
  assert.equal(
    getSafeReturnPath("//example.com/path", fallback),
    fallback,
  );
});

test("rejects non-root-relative paths", () => {
  assert.equal(
    getSafeReturnPath("components", fallback),
    fallback,
  );
});

test("rejects non-string values", () => {
  assert.equal(getSafeReturnPath(undefined, fallback), fallback);
  assert.equal(getSafeReturnPath(null, fallback), fallback);
});

test("rejects backslash-based external URLs", () => {
  assert.equal(
    getSafeReturnPath("/\\\\example.com", fallback),
    fallback,
  );
  assert.equal(
    getSafeReturnPath("/\\example.com", fallback),
    fallback,
  );
});

test("rejects http, javascript, empty, and encoded protocol-relative inputs", () => {
  assert.equal(getSafeReturnPath("http://example.com", fallback), fallback);
  assert.equal(getSafeReturnPath("javascript:alert(1)", fallback), fallback);
  assert.equal(getSafeReturnPath("", fallback), fallback);
  assert.equal(getSafeReturnPath("%2F%2Fexample.com", fallback), fallback);
});
