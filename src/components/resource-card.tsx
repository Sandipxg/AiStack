import Link from "next/link";
import type { CardData } from "@/content/card";
import { cn } from "@/lib/utils";
import { CardPreview } from "./card-preview";
import { LikeButton } from "./like-button";
import { SaveButton } from "./save-button";
import { ShareButton } from "./share-button";

/** Preview on top, then title, summary, and save / share actions. */
export function ResourceCard({ item, className, onRemove }: { item: CardData; className?: string; onRemove?: () => void }) {
  const href = `/${item.kind}/${item.slug}`;
  return (
    <article
      className={cn(
        "group relative overflow-hidden rounded-xl border border-line bg-surface transition hover:border-subtle/60 hover:shadow-[0_1px_0_0_var(--line),0_8px_24px_-12px_rgb(0_0_0/.15)]",
        className,
      )}
    >
      <CardPreview slug={item.slug} preview={item.preview} />
      <LikeButton kind={item.kind} slug={item.slug} title={item.title} overlay className="absolute right-2.5 top-2.5 z-20" />
      <div className="flex items-start gap-2 p-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-bold leading-snug tracking-tight sm:text-lg">
            <Link href={href} className="after:absolute after:inset-0 hover:text-brand">
              {item.title}
            </Link>
          </h3>
          <p className="mt-1 line-clamp-2 text-sm text-dim">{item.summary}</p>
        </div>
        <div className="relative z-10 -mr-1.5 -mt-1 flex shrink-0 items-center">
          <SaveButton kind={item.kind} slug={item.slug} title={item.title} onRemove={onRemove} />
          <ShareButton path={href} title={item.title} summary={item.summary} mode="quick" />
        </div>
      </div>
    </article>
  );
}
