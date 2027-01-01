import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";

export function CodeBlock({
  code,
  title,
  html,
  className,
  wrap,
  maxHeight,
}: {
  code: string;
  title?: string;
  /** Pre-rendered Shiki HTML from the server; CopyButton always copies raw `code`. */
  html?: string;
  className?: string;
  wrap?: boolean;
  maxHeight?: number;
}) {
  return (
    <div className={cn("overflow-hidden rounded-xl border border-line bg-surface-2", className)}>
      <div className="flex items-center justify-between border-b border-line px-3 py-1.5">
        <span className="font-mono text-xs text-subtle">{title ?? "shell"}</span>
        <CopyButton value={code} label="Copy" />
      </div>
      {html ? (
        <div
          className={cn(
            "shiki-code scrollbar-thin overflow-auto p-3 font-mono text-[13px] leading-relaxed",
            wrap ? "[&_pre]:whitespace-pre-wrap [&_pre]:break-words" : "[&_pre]:whitespace-pre",
          )}
          style={maxHeight ? { maxHeight } : undefined}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <pre
          className={cn(
            "scrollbar-thin overflow-auto p-3 font-mono text-[13px] leading-relaxed text-fg",
            wrap ? "whitespace-pre-wrap break-words" : "whitespace-pre",
          )}
          style={maxHeight ? { maxHeight } : undefined}
        >
          <code>{code}</code>
        </pre>
      )}
    </div>
  );
}
