import { cacheLife } from "next/cache";
import { createHighlighter, type Highlighter } from "shiki";

export type HighlightLang = "tsx" | "ts" | "html" | "css" | "json" | "md" | "bash";

const LANGS: HighlightLang[] = ["tsx", "ts", "html", "css", "json", "md", "bash"];
export const MAX_HIGHLIGHT_CHARS = 50_000;
export const MAX_HIGHLIGHT_LINES = 1_500;

let highlighterPromise: Promise<Highlighter> | null = null;

function getHighlighter() {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ["github-light", "github-dark"],
      langs: LANGS,
    });
  }
  return highlighterPromise;
}

/** Infer a Shiki language from a code block title or filename. */
export function langFromTitle(title?: string): HighlightLang | undefined {
  if (!title) return "bash";
  const lower = title.toLowerCase();
  if (/\.(tsx|jsx)$/.test(lower)) return "tsx";
  if (/\.(ts|mts|cts|js|mjs|cjs)$/.test(lower)) return "ts";
  if (/\.html?$/.test(lower)) return "html";
  if (/\.css$/.test(lower)) return "css";
  if (/\.json$/.test(lower)) return "json";
  if (/\.(md|mdx|mdc)$/.test(lower)) return "md";
  if (/\.(sh|bash|zsh)$/.test(lower)) return "bash";
  if (lower === "terminal" || lower === "shell" || lower === "shadcn cli") return "bash";
  return undefined;
}

/**
 * Render dual-theme Shiki HTML on the server. Returns undefined for very long
 * files, unsupported languages, or errors so CodeBlock falls back to plain text.
 */
export async function highlightCode(code: string, lang?: HighlightLang): Promise<string | undefined> {
  "use cache";
  cacheLife("max");
  if (!lang || !code || code.length > MAX_HIGHLIGHT_CHARS) return undefined;
  let lines = 1;
  for (let i = 0; i < code.length; i++) {
    if (code.charCodeAt(i) === 10 && ++lines > MAX_HIGHLIGHT_LINES) return undefined;
  }
  try {
    const hl = await getHighlighter();
    return hl.codeToHtml(code, {
      lang,
      themes: { light: "github-light", dark: "github-dark" },
      defaultColor: "light",
    });
  } catch {
    return undefined;
  }
}
