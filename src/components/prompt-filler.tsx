"use client";

import { useId, useMemo, useState } from "react";
import { CodeBlock } from "./code-block";
import { OpenInClaude } from "./open-in-claude";

/**
 * Replace `{{name}}` placeholders in a single pass using a replacer function.
 * Values are inserted verbatim (so `$&`, `$$`, and `{{other}}` are never re-interpreted).
 * Empty fields keep their original `{{name}}` placeholder.
 */
export function fillPrompt(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, name: string) => {
    const value = Object.hasOwn(values, name) ? values[name] : "";
    return value.length > 0 ? value : match;
  });
}

function formatLabel(name: string): string {
  return name.replaceAll("_", " ");
}

/** Interactive prompt viewer with local-only placeholder inputs. */
export function PromptFiller({
  prompt,
  variables,
  worksWith,
  highlightedHtml,
}: {
  prompt: string;
  variables: string[];
  worksWith: string[];
  highlightedHtml?: string;
}) {
  const baseId = useId();
  const [values, setValues] = useState<Record<string, string>>({});

  const hasAnyValue = useMemo(
    () => variables.some((name) => (values[name] ?? "").length > 0),
    [variables, values],
  );
  const filled = useMemo(
    () => (hasAnyValue ? fillPrompt(prompt, values) : prompt),
    [hasAnyValue, prompt, values],
  );

  return (
    <>
      <section className="rounded-xl border border-line bg-surface p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-bold">Prompt</h2>
          <OpenInClaude prompt={filled} />
        </div>

        <div className="mb-4 rounded-xl border border-line bg-surface-2/60 p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-dim">
              Fill in placeholders
            </p>
            {hasAnyValue && (
              <button
                type="button"
                onClick={() => setValues({})}
                className="text-xs font-medium text-brand hover:underline"
              >
                Clear all
              </button>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {variables.map((name) => {
              const id = `${baseId}-${name}`;
              return (
                <div key={name} className="space-y-1">
                  <label htmlFor={id} className="block text-xs font-medium text-fg">
                    {formatLabel(name)}{" "}
                    <span className="font-mono font-normal text-subtle">{`{{${name}}}`}</span>
                  </label>
                  <textarea
                    id={id}
                    rows={1}
                    value={values[name] ?? ""}
                    onChange={(e) => {
                      const next = e.target.value;
                      setValues((prev) => ({ ...prev, [name]: next }));
                    }}
                    placeholder={`{{${name}}}`}
                    autoComplete="off"
                    className="block min-h-9 w-full resize-y rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-fg placeholder:text-subtle transition focus:border-brand"
                  />
                </div>
              );
            })}
          </div>
          <p className="mt-2.5 text-xs text-subtle">
            Stays in your browser — nothing you type is sent or stored.
          </p>
        </div>

        <CodeBlock
          code={filled}
          html={hasAnyValue ? undefined : highlightedHtml}
          title="prompt.md"
          wrap
        />
      </section>

      <section className="rounded-xl border border-line bg-surface p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-bold">How to use it</h2>
        </div>
        <p className="text-sm text-dim">
          Fill in the fields above — empty fields keep their placeholder in the copied prompt.
        </p>
        <p className="mt-3 text-sm text-dim">Works with: {worksWith.join(", ")}.</p>
      </section>
    </>
  );
}
