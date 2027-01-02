/**
 * Build step (runs before dev and build). Collects everything that pages and
 * routes would otherwise read from disk:
 *
 * - src/registry/aistack/**.tsx  -> source + npm deps per component (registry + Code tab)
 * - src/content/docs/*.md        -> component docs
 * - src/registry/demos/<pack>/<slug>.tsx -> lazy demo loaders (one chunk per demo)
 * - src/content/data/<kind>/*.json       -> pack data, imported by the content layer
 * - cssVars/css on component items       -> real CSS for previews
 *
 * Fails loudly on duplicate component file names, which would collide in the registry.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, join, relative } from "node:path";
// Node runs this import by stripping types: keep taxonomy.ts to erasable TS, with file extensions on runtime imports.
import { KINDS as TAXONOMY } from "../src/content/taxonomy.ts";

const root = join(import.meta.dirname, "..");
const src = join(root, "src");

function walk(dir: string, ext: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const p = join(dir, name);
      return statSync(p).isDirectory() ? walk(p, ext) : p.endsWith(ext) ? [p] : [];
    });
}

/* ---------- component sources ---------- */

const IGNORED_DEPS = new Set(["react", "react-dom", "next"]);
const sources: Record<string, { file: string; dir: string; code: string; dependencies: string[] }> = {};
const dupes: string[] = [];
for (const path of [...walk(join(src, "registry/aistack"), ".tsx"), ...walk(join(src, "registry/aistack"), ".ts")]) {
  const name = basename(path).replace(/\.tsx?$/, "");
  if (sources[name]) dupes.push(`${relative(root, path)} and ${sources[name].dir}/${sources[name].file}`);
  const code = readFileSync(path, "utf8");
  const deps = [
    ...code.matchAll(/^\s*import[\s\S]*?\sfrom\s+["']([^"'.][^"']*)["']/gm),
    ...code.matchAll(/^\s*import\s+["']([^"'.][^"']*)["']/gm),
  ]
    .map((m) => m[1])
    .filter((d) => !d.startsWith("@/"))
    .map((d) => (d.startsWith("@") ? d.split("/").slice(0, 2).join("/") : d.split("/")[0]))
    .filter((d) => !IGNORED_DEPS.has(d));
  sources[name] = { file: basename(path), dir: relative(src, join(path, "..")), code, dependencies: [...new Set(deps)] };
}
if (dupes.length) {
  console.error(`registry: duplicate component file names:\n  ${dupes.join("\n  ")}`);
  process.exit(1);
}

/* ---------- docs ---------- */

const docs: Record<string, string> = {};
for (const path of walk(join(src, "content/docs"), ".md")) docs[basename(path, ".md")] = readFileSync(path, "utf8");

/* ---------- pack data ---------- */

const KINDS = ["components", "prompts", "agents", "rules"];
/* ---------- pack data checks (rules: docs/IMPORT_SPEC.md) ---------- */

const REQUIRED: Record<string, string[]> = {
  components: [],
  prompts: ["prompt"],
  agents: ["content"],
  rules: ["content", "filename"],
};
const problems: string[] = [];
const filled = (v: unknown) => typeof v === "string" && v.trim() !== "";

if (!existsSync(join(root, "third-party/kit.LICENSE.txt"))) {
  problems.push("src/content/data/ui-kit.json: all items: missing licence file third-party/kit.LICENSE.txt");
}

for (const kind of KINDS) {
  const categories = new Set(TAXONOMY.find((k) => k.id === kind)?.categories.map((c) => c.id));
  const seen = new Map<string, string>(); // slug -> file that used it first
  if (kind === "components") {
    for (const it of JSON.parse(readFileSync(join(src, "content/data/ui-kit.json"), "utf8"))) seen.set(it.slug, "src/content/data/ui-kit.json");
  }
  // AiStack originals are written in TypeScript, so their slugs are read from the source text.
  if (kind === "components" || kind === "prompts") {
    const own = readFileSync(join(src, `content/${kind}.ts`), "utf8");
    for (const m of own.matchAll(/\bslug: "([^"]+)"/g)) seen.set(m[1], `src/content/${kind}.ts`);
  }
  for (const path of walk(join(src, "content/data", kind), ".json")) {
    const file = relative(root, path);
    const licence = `third-party/${basename(path, ".json")}.LICENSE.txt`;
    if (!existsSync(join(root, licence))) problems.push(`${file}: all items: missing licence file ${licence}`);
    let items: unknown;
    try {
      items = JSON.parse(readFileSync(path, "utf8"));
    } catch (e) {
      problems.push(`${file}: whole file: invalid JSON (${(e as Error).message})`);
      continue;
    }
    if (!Array.isArray(items)) {
      problems.push(`${file}: whole file: expected an array of items`);
      continue;
    }
    items.forEach((raw, i) => {
      const it = (raw ?? {}) as Record<string, unknown>;
      const where = `${file}: ${filled(it.slug) ? it.slug : `item #${i + 1}`}`;
      const required = ["slug", "title", "summary", "category", ...REQUIRED[kind]];
      if (it.html != null) required.push("html", "cssCode");
      else if (kind === "components" && filled(it.slug)) {
        const source = `src/registry/aistack/${basename(path, ".json")}/${it.slug}.tsx`;
        if (!existsSync(join(root, source))) problems.push(`${where}: no "html" and no source file ${source}`);
      }
      for (const field of required) if (!filled(it[field])) problems.push(`${where}: missing required field "${field}"`);
      if (!Array.isArray(it.tags) || it.tags.length === 0) problems.push(`${where}: missing required field "tags"`);
      if (filled(it.category) && !categories.has(it.category as string)) problems.push(`${where}: unknown category "${it.category}"`);
      const origin = it.origin as Record<string, unknown> | undefined;
      if (!origin) problems.push(`${where}: missing "origin"`);
      else for (const field of ["repo", "license"]) if (!filled(origin[field])) problems.push(`${where}: missing required field "origin.${field}"`);
      if (filled(it.slug)) {
        const first = seen.get(it.slug as string);
        if (first) problems.push(`${where}: repeated slug, already used in ${first}`);
        else seen.set(it.slug as string, file);
      }
    });
  }
}
if (problems.length) {
  console.error(`registry: ${problems.length} problem(s) in pack data:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}

const packImports: string[] = [];
const packExports: string[] = [];
const componentItems: { slug: string; cssVars?: Record<string, Record<string, string>>; css?: Record<string, unknown> }[] = [];
for (const kind of KINDS) {
  const files = walk(join(src, "content/data", kind), ".json");
  const ids: string[] = [];
  files.forEach((path, i) => {
    const id = `${kind.replace(/\W/g, "_")}_${i}`;
    const data = JSON.parse(readFileSync(path, "utf8")); // fail early on invalid JSON
    const importPath = path;
    packImports.push(`import ${id} from "@/${relative(src, importPath)}";`);
    ids.push(id);
    if (kind === "components") componentItems.push(...data);
  });
  packExports.push(`  ${kind}: [${ids.map((id) => `...(${id} as unknown[])`).join(", ")}],`);
}
writeFileSync(
  join(src, "content/packs.generated.ts"),
  `// Generated by scripts/build-registry.mts. Do not edit.\n${packImports.join("\n")}\n\nexport const PACKS = {\n${packExports.join("\n")}\n};\n`,
);

/* ---------- demo loaders ---------- */

const demoLines: string[] = [];
for (const path of walk(join(src, "registry/demos"), ".tsx")) {
  const rel = relative(join(src, "registry"), path).replace(/\.tsx$/, "");
  if (rel.split("/").length < 3) continue; // only demos/<pack>/<slug>.tsx
  demoLines.push(`  ${JSON.stringify(basename(path, ".tsx"))}: () => import("./${rel}"),`);
}
writeFileSync(
  join(src, "registry/demo-loaders.generated.ts"),
  `// Generated by scripts/build-registry.mts. Do not edit.\nimport type { ComponentType } from "react";\n\nexport const DEMO_LOADERS: Record<string, () => Promise<{ default: ComponentType }>> = {\n${demoLines.join("\n")}\n};\n`,
);

/* ---------- CSS from registry metadata ---------- */

function cssBlock(selector: string, body: unknown, indent = ""): string {
  const inner = Object.entries(body as Record<string, unknown>)
    .map(([k, v]) => (typeof v === "object" && v !== null ? cssBlock(k, v, indent + "  ") : `${indent}  ${k}: ${String(v)};`))
    .join("\n");
  return `${indent}${selector} {\n${inner}\n${indent}}`;
}

const themeVars = new Map<string, string>();
const lightVars = new Map<string, string>();
const darkVars = new Map<string, string>();
const rawRules = new Map<string, Record<string, unknown>>();

/** Merge nested CSS objects so blocks like "@layer components" from many items combine instead of overwriting. */
function mergeCss(target: Record<string, unknown>, source: Record<string, unknown>, path: string, slug: string) {
  for (const [k, v] of Object.entries(source)) {
    const cur = target[k];
    if (typeof v === "object" && v !== null && typeof cur === "object" && cur !== null) {
      mergeCss(cur as Record<string, unknown>, v as Record<string, unknown>, `${path} ${k}`, slug);
    } else {
      if (cur !== undefined && JSON.stringify(cur) !== JSON.stringify(v)) console.warn(`registry: ${path} ${k} redefined by ${slug}`);
      target[k] = typeof v === "object" && v !== null ? structuredClone(v) : v;
    }
  }
}
for (const item of componentItems) {
  for (const [k, v] of Object.entries(item.cssVars?.theme ?? {})) themeVars.set(k, v);
  for (const [k, v] of Object.entries(item.cssVars?.light ?? {})) lightVars.set(k, v);
  for (const [k, v] of Object.entries(item.cssVars?.dark ?? {})) darkVars.set(k, v);
  for (const [sel, body] of Object.entries(item.css ?? {})) {
    if (typeof body !== "object" || body === null) continue;
    if (!rawRules.has(sel)) rawRules.set(sel, {});
    mergeCss(rawRules.get(sel)!, body as Record<string, unknown>, sel, item.slug);
  }
}
const vars = (m: Map<string, string>) => [...m].map(([k, v]) => `  --${k}: ${v};`).join("\n");
const css = [
  "/* Generated by scripts/build-registry.mts from component metadata. Do not edit. */",
  themeVars.size ? `@theme inline {\n${vars(themeVars)}\n}` : "",
  lightVars.size ? `:root {\n${vars(lightVars)}\n}` : "",
  darkVars.size ? `.dark {\n${vars(darkVars)}\n}` : "",
  ...[...rawRules].map(([sel, body]) => cssBlock(sel, body)),
]
  .filter(Boolean)
  .join("\n\n");
writeFileSync(join(src, "app/registry.generated.css"), css + "\n");

/* ---------- sources + docs module ---------- */

const baseUiNames = [
  ...walk(join(src, "components/ui"), ".tsx").map((p) => basename(p, ".tsx")),
  ...walk(join(src, "hooks"), ".ts").map((p) => basename(p, ".ts")),
].sort();

writeFileSync(
  join(src, "registry/generated.ts"),
  `// Generated by scripts/build-registry.mts. Do not edit.
export const REGISTRY_SOURCES: Record<string, { file: string; dir: string; code: string; dependencies: string[] }> = ${JSON.stringify(sources)};

export const COMPONENT_DOCS: Record<string, string> = ${JSON.stringify(docs)};

/** Names of the shadcn base components and hooks; our items with these names install as aistack-<name>. */
export const BASE_UI_NAMES: string[] = ${JSON.stringify(baseUiNames)};
`,
);

console.log(
  `registry: ${Object.keys(sources).length} source files, ${Object.keys(docs).length} docs, ${demoLines.length} demos, ${componentItems.length} pack components, ${rawRules.size} css rules`,
);

/* ---------- third-party notices ---------- */

const PACK_PATHS: Record<string, string> = {
  kit: "src/registry/aistack/*.tsx (files with a copyright header) and src/content/docs",
};
const noticeFiles = existsSync(join(root, "third-party"))
  ? readdirSync(join(root, "third-party")).filter((f) => f.endsWith(".LICENSE.txt")).sort()
  : [];
const sections = noticeFiles.map((f) => {
  const pack = f.replace(/\.LICENSE\.txt$/, "");
  const [first, ...rest] = readFileSync(join(root, "third-party", f), "utf8").split("\n");
  const source = first.replace(/^Source:\s*/, "");
  const where = PACK_PATHS[pack] ?? `pack \`${pack}\` (src/registry/aistack/${pack}/, src/registry/demos/${pack}/, src/content/data/*/${pack}.json)`;
  return `## ${pack}\n\nUsed in: ${where}\nOriginal source: ${source}\n\n\`\`\`\n${rest.join("\n").trim()}\n\`\`\`\n`;
});
writeFileSync(
  join(root, "THIRD_PARTY_NOTICES.md"),
  `# Third-party notices\n\nParts of AiStack are copied or adapted from open-source projects. Their licenses\nrequire keeping the notices below. Files copied from them also carry a short\ncopyright header. Generated by scripts/build-registry.mts from third-party/*.LICENSE.txt.\n\n${sections.join("\n")}`,
);

/* ---------- origins report ---------- */

type OriginRow = { slug: string; origin?: { repo?: string; path?: string | null; name?: string | null; commit?: string | null; license?: string } };
const csvCell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const originRows = ["kind,pack,slug,upstream_name,repo,path,commit,license"];
for (const kind of KINDS) {
  for (const path of walk(join(src, "content/data", kind), ".json")) {
    const pack = basename(path, ".json");
    for (const it of JSON.parse(readFileSync(path, "utf8")) as OriginRow[]) {
      const o = it.origin ?? {};
      originRows.push([kind, pack, it.slug, o.name, o.repo, o.path, o.commit, o.license].map(csvCell).join(","));
    }
  }
}
for (const it of JSON.parse(readFileSync(join(src, "content/data/ui-kit.json"), "utf8")) as OriginRow[]) {
  const o = it.origin ?? {};
  originRows.push(["components", "kit", it.slug, o.name, o.repo, o.path, o.commit, o.license].map(csvCell).join(","));
}
writeFileSync(join(root, "docs/origins.csv"), originRows.join("\n") + "\n");
