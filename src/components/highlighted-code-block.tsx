import { highlightCode, langFromTitle, type HighlightLang } from "@/lib/highlight";
import { CodeBlock } from "./code-block";

/** Server-rendered CodeBlock with Shiki syntax highlighting. */
export async function HighlightedCodeBlock({
  code,
  lang,
  title,
  className,
  wrap,
  maxHeight,
}: {
  code: string;
  lang?: HighlightLang;
  title?: string;
  className?: string;
  wrap?: boolean;
  maxHeight?: number;
}) {
  const html = await highlightCode(code, lang ?? langFromTitle(title));
  return <CodeBlock code={code} html={html} title={title} className={className} wrap={wrap} maxHeight={maxHeight} />;
}
