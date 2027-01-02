"use client";

import type { OrbitalImageWheelItem } from "@/registry/aistack/smooth/orbital-image-wheel";
import OrbitalImageWheel from "@/registry/aistack/smooth/orbital-image-wheel";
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

const MOTIFS = [
  "alpine",
  "forest",
  "coast",
  "glacier",
  "terraces",
  "dunes",
  "estuary",
  "river",
] as const;

const items: OrbitalImageWheelItem[] = MOTIFS.map((id) => ({
  alt: GALLERY_ART[id].alt,
  id,
  image: GALLERY_ART[id].src,
  label: id,
}));

export default function OrbitalImageWheelDemo() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-4 px-4 py-8">
      <OrbitalImageWheel autoRotate autoRotateSpeed={10} items={items} snap />
    </div>
  );
}
