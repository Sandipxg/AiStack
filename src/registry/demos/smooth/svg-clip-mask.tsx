"use client";

import SvgClipMask from "@/registry/aistack/smooth/svg-clip-mask";
import Image from "next/image";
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

const MORPH_PATHS = [
  "M0.5,0.02 C0.75,0.02 0.98,0.25 0.98,0.5 C0.98,0.75 0.75,0.98 0.5,0.98 C0.25,0.98 0.02,0.75 0.02,0.5 C0.02,0.25 0.25,0.02 0.5,0.02 Z",
  "M0.5,0.1 C0.85,0.05 0.95,0.35 0.9,0.55 C0.95,0.85 0.65,0.95 0.5,0.9 C0.15,0.98 0.05,0.65 0.1,0.45 C0.05,0.15 0.35,0.05 0.5,0.1 Z",
];

export default function SvgClipMaskDemo() {
  return (
    <div className="grid min-h-72 w-full place-items-center">
      <SvgClipMask animate="morph" morphPaths={MORPH_PATHS} shape="blob">
        <Image
          {...GALLERY_ART.coast}
          className="size-56 object-cover sm:size-64"
          height={560}
          unoptimized
          width={900}
        />
      </SvgClipMask>
    </div>
  );
}
