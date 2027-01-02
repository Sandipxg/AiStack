"use client";

import TimeMachineStack from "@/registry/aistack/smooth/time-machine-stack";
import Image from "next/image";
import { useState } from "react";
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

const items = [
  GALLERY_ART.coast,
  GALLERY_ART.glacier,
  GALLERY_ART.alpine,
  GALLERY_ART.terraces,
].map((image) => ({
  content: (
    <Image
      {...image}
      className="h-full w-full select-none object-cover"
      draggable={false}
      height={560}
      width={900}
      unoptimized
    />
  ),
  id: image.src,
}));

export default function TimeMachineStackDemo() {
  const [index, setIndex] = useState(0);
  return (
    <div className="flex h-80 w-full max-w-lg flex-col justify-center">
      <TimeMachineStack
        className="min-h-0 flex-1"
        index={index}
        items={items}
        onIndexChange={setIndex}
      />
    </div>
  );
}
