"use client";

import type { ReactNode, ComponentPropsWithoutRef } from "react";

import ScrollImageReveal, {
  type ScrollImageRevealMask,
} from "@/registry/aistack/smooth/scroll-image-reveal";
import { useRef, useState } from "react";
import { photoSrc } from "@/registry/aistack/smooth/scene-art";

const GALLERY_ART = {
  alpine: { alt: "Alpine peaks above a sunlit valley", src: photoSrc("alpine") },
  canyon: { alt: "Orange light falling into a canyon", src: photoSrc("canyon") },
  cinema: { alt: "Open-air cinema under garden lights", src: photoSrc("cinema") },
  coast: { alt: "Foaming surf on a black-sand coast", src: photoSrc("coast") },
  cove: { alt: "Warm cliffs above a calm cove", src: photoSrc("cove") },
  dawn: { alt: "Surfers walking towards the ocean at sunrise", src: photoSrc("dawn") },
  dunes: { alt: "Pink dunes at dusk", src: photoSrc("dunes") },
  estuary: { alt: "Birds above a green estuary", src: photoSrc("estuary") },
  forest: { alt: "Sunbeams between evergreen trees", src: photoSrc("forest") },
  glacier: { alt: "Pale icebergs in a calm lagoon", src: photoSrc("glacier") },
  meadow: { alt: "A wildflower meadow", src: photoSrc("meadow") },
  river: { alt: "A slow river through hills", src: photoSrc("river") },
  supper: { alt: "A long table set for supper", src: photoSrc("supper") },
  terraces: { alt: "Green terraces on a hillside", src: photoSrc("terraces") },
  terracotta: { alt: "Terracotta rooftops", src: photoSrc("terracotta") },
  wind: { alt: "Wind turbines on a ridge", src: photoSrc("wind") },
  yoga: { alt: "A quiet morning stretch", src: photoSrc("yoga") },
} as const;

const MASKS = [
  { label: "Wipe", value: "wipe" },
  { label: "Curtain", value: "curtain" },
  { label: "Circle", value: "circle" },
  { label: "Blinds", value: "blinds" },
  { label: "Scale", value: "scale" },
] as const;

export default function ScrollImageRevealDemo() {
  const scroll = useRef<HTMLDivElement>(null);
  const [mask, setMask] = useState<ScrollImageRevealMask>("circle");

  return (
    <div className="w-full max-w-lg">
      <div
        aria-label="Photo reveal"
        className="focus-visible:ring-[3px] focus-visible:ring-ring/80 relative h-72 overflow-y-auto overscroll-contain rounded-xl outline-none"
        ref={scroll}
        role="region"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: allow keyboard access to the nested scroll viewport.
        tabIndex={0}
      >
        <div aria-hidden="true" className="h-20" />
        <ScrollImageReveal
          {...GALLERY_ART.river}
          className="h-52 w-full"
          container={scroll}
          mask={mask}
          offset={["start 0.8", "end 0.75"]}
          parallax={18}
        />
        <div aria-hidden="true" className="h-36" />
      </div>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Mask"
          onChange={(event) => {
            const selected = MASKS.find(
              ({ value }) => value === event.currentTarget.value
            );
            if (selected) {
              setMask(selected.value);
              scroll.current?.scrollTo({ top: 0 });
            }
          }}
          options={MASKS}
          value={mask}
        />
      </DemoOptionsPanel>
    </div>
  );
}

function DemoOptionSelect({
  label,
  options,
  ...props
}: Omit<ComponentPropsWithoutRef<"select">, "children"> & {
  label: string;
  options: readonly { label: string; value: string }[];
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <select className="rounded-md border bg-background px-2 py-1.5 text-sm" {...props}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function DemoOptionsPanel({ children }: { children: ReactNode }) {
  return <div className="mt-3 flex flex-wrap items-center justify-end gap-2">{children}</div>;
}
