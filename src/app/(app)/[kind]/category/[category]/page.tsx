import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KINDS, getCategory, getKind } from "@/content";
import { KindListing } from "@/components/kind-listing";
import type { Kind } from "@/content";

export function generateStaticParams() {
  return KINDS.flatMap((k) => k.categories.map((c) => ({ kind: k.id, category: c.id })));
}

export async function generateMetadata({ params }: PageProps<"/[kind]/category/[category]">): Promise<Metadata> {
  const { kind, category } = await params;
  const cat = getCategory(kind as Kind, category);
  const k = getKind(kind);
  return cat && k ? { title: `${cat.name} ${k.name}`, description: cat.description } : {};
}

export default async function CategoryPage({ params }: PageProps<"/[kind]/category/[category]">) {
  const { kind: kindId, category } = await params;
  const kind = getKind(kindId);
  if (!kind || !kind.categories.some((c) => c.id === category)) notFound();
  return <KindListing kind={kind} category={category} />;
}
