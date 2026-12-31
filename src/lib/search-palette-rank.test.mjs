import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const srcRoot = path.resolve(import.meta.dirname, "..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const target = path.join(srcRoot, `${specifier.slice(2)}.ts`);
      return { shortCircuit: true, url: pathToFileURL(target).href };
    }
    if (specifier.startsWith("./") && !path.extname(specifier) && context.parentURL?.startsWith("file:")) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const target = path.join(parentDir, `${specifier}.ts`);
      return { shortCircuit: true, url: pathToFileURL(target).href };
    }
    return nextResolve(specifier, context);
  },
});

const { matchesIfNoneMatch } = await import("./search-index-cache.ts");
const { buildIndexedEntries, isSearchIndex, rankPaletteEntries } = await import("./search-palette-rank.ts");
const { prepareQuery, prepareSearchItem, scorePrecomputedItem, scoreSearchItem } = await import("./search-rank.ts");
const { KINDS } = await import("../content/taxonomy.ts");

function naiveRank(entries, query, kind = "all", perGroup = 5, singleKindLimit = 30) {
  const prepared = prepareQuery(query);
  if (!prepared.terms.length) return { groups: [], totals: {} };
  const hits = [];
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (kind !== "all" && e.k !== kind) continue;
    const s = scoreSearchItem({ title: e.t, body: `${e.d} ${e.c}` }, prepared);
    if (s > 0) hits.push({ e, s });
  }
  hits.sort((a, b) => b.s - a.s);
  const ranked = hits.map((x) => x.e);
  const totals = {};
  for (const e of ranked) totals[e.k] = (totals[e.k] ?? 0) + 1;
  const groups = KINDS.map((k) => ({
    kind: k.id,
    items: ranked.filter((e) => e.k === k.id).slice(0, kind === "all" ? perGroup : singleKindLimit),
  })).filter((g) => g.items.length);
  return { groups, totals };
}

test("matchesIfNoneMatch handles exact, weak, lists, wildcard, and mismatches", () => {
  const etag = '"abc123"';
  assert.equal(matchesIfNoneMatch(null, etag), false);
  assert.equal(matchesIfNoneMatch("", etag), false);
  assert.equal(matchesIfNoneMatch('"abc123"', etag), true);
  assert.equal(matchesIfNoneMatch('W/"abc123"', etag), true);
  assert.equal(matchesIfNoneMatch('"abc123"', 'W/"abc123"'), true);
  assert.equal(matchesIfNoneMatch('"other", "abc123", "third"', etag), true);
  assert.equal(matchesIfNoneMatch("*", etag), true);
  assert.equal(matchesIfNoneMatch('"other", "nope"', etag), false);
});

test("isSearchIndex validates entries strictly", () => {
  assert.equal(isSearchIndex([{ k: "components", s: "a", t: "A", d: "desc", c: "Cards" }]), true);
  assert.equal(isSearchIndex([]), true);
  assert.equal(isSearchIndex(null), false);
  assert.equal(isSearchIndex([{ k: "unknown", s: "a", t: "A", d: "desc", c: "Cards" }]), false);
  assert.equal(isSearchIndex([{ k: "prompts", s: "a", t: "A", d: 123, c: "Testing" }]), false);
});

test("scorePrecomputedItem matches scoreSearchItem across exact, prefix, substring, fuzzy, and featured cases", () => {
  const items = [
    { title: "Approval Card", body: "Human in the loop permission gate Agent UI", featured: true },
    { title: "Marquee Banner", body: "Smooth infinite scrolling strip Motion" },
    { title: "TypeScript Guard", body: "Strict runtime validation rules Languages" },
    { title: "Sub-word PrefixedCard", body: "Contains prefix match and repeated words words" },
    { title: "Code Review", body: "Review diffs for bugs and clarity Code Review" },
    { title: "Loader", body: "Minimal spinner animation Feedback" },
  ];
  const queries = [
    "",
    "   ",
    "approval card",
    "approval",
    "aproval",      // delete typo
    "approoval",    // insert typo
    "apbroval",     // substitution typo
    "aproavl",      // adjacent swap? no, 2 edits -> should miss both
    "apporval",     // adjacent swap (1 edit)
    "typescrpt",    // body/title typo
    "markee",       // 2 edits from marquee -> miss both
    "marque",       // 1 edit from marquee -> hit both
    "card",
    "prefixed",
    "word",
    "review diffs",
    "code",
    "load",
    "zzzzzz",
  ];

  for (const item of items) {
    const precomputed = prepareSearchItem(item);
    for (const q of queries) {
      const prepared = prepareQuery(q);
      assert.equal(
        scorePrecomputedItem(precomputed, prepared),
        scoreSearchItem(item, prepared),
        `Mismatch for item="${item.title}" query="${q}"`,
      );
    }
  }
});

test("rankPaletteEntries preserves exact results, counts, and tie-breaking order", () => {
  const entries = [];
  for (let i = 0; i < 40; i++) {
    entries.push({ k: "components", s: `comp-${i}`, t: `Widget ${i}`, d: "Interactive approval card marquee", c: "Cards" });
    entries.push({ k: "prompts", s: `prompt-${i}`, t: `Prompt ${i}`, d: "Code review approval typescript", c: "Code Review" });
    entries.push({ k: "agents", s: `agent-${i}`, t: `Agent ${i}`, d: "Specialist typescript reviewer", c: "Core Development" });
    entries.push({ k: "rules", s: `rule-${i}`, t: `Rule ${i}`, d: "Strict typescript next.js rules", c: "Frontend" });
  }
  entries.push({ k: "components", s: "exact", t: "Approval Card", d: "Exact match", c: "Agent UI" });

  const indexed = buildIndexedEntries(entries);
  const queries = ["", "approval card", "aproval", "typescrpt", "code review", "widget 12", "marque", "nonexistent"];
  const kinds = ["all", "components", "prompts", "agents", "rules"];

  for (const q of queries) {
    for (const k of kinds) {
      assert.deepEqual(
        rankPaletteEntries(indexed, q, k),
        naiveRank(entries, q, k),
        `Mismatch for query="${q}" kind="${k}"`,
      );
    }
  }
});
