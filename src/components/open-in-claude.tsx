"use client";

import { ExternalLink } from "lucide-react";
import { useState } from "react";

const CLAUDE_URL = "https://claude.ai/new";

// Conservative URL length limit, including encoded prompt.
const MAX_URL_LENGTH = 8000;

export function OpenInClaude({ prompt }: { prompt: string }) {
  const [message, setMessage] = useState("");
  const url = `${CLAUDE_URL}?q=${encodeURIComponent(prompt)}`;

  const className =
    "inline-flex items-center gap-1 rounded-lg bg-fg px-3 py-1.5 text-xs font-semibold text-bg hover:opacity-90";

  if (url.length <= MAX_URL_LENGTH) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className={className}
      >
        Open in Claude <ExternalLink className="size-3" />
      </a>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        className={className}
        onClick={async () => {
          const copy = navigator.clipboard.writeText(prompt);
          const tab = window.open("about:blank", "_blank");

          if (tab) tab.opener = null;

          try {
            await copy;
            window.dispatchEvent(new Event("aistack:copy"));

            setMessage(
              "Prompt copied. Paste it into Claude."
            );
          } catch {
            setMessage(
              "Could not copy automatically. Copy the prompt manually."
            );
          }

          if (tab) {
            tab.location.href = CLAUDE_URL;
          }
        }}
      >
        Copy &amp; Open in Claude
        <ExternalLink className="size-3" />
      </button>

      <p className="text-xs text-dim" role="status">
        {message || "Long prompt — copy and paste into Claude."}
      </p>

      {message && (
        <a
          href={CLAUDE_URL}
          target="_blank"
          rel="noreferrer"
          className="text-xs text-brand hover:underline"
        >
          Open Claude manually
        </a>
      )}
    </div>
  );
}
