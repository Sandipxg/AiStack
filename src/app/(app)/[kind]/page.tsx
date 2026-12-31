import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KINDS, getKind } from "@/content";
import { KindListing } from "@/components/kind-listing";

export function generateStaticParams() {
  return KINDS.map((k) => ({ kind: k.id }));
}

export async function generateMetadata({ params }: PageProps<"/[kind]">): Promise<Metadata> {
  const kind = getKind((await params).kind);
  return kind ? { title: kind.name, description: kind.description } : {};
}

export default async function KindPage({ params }: PageProps<"/[kind]">) {
  const kind = getKind((await params).kind);
  if (!kind) notFound();
  return <KindListing kind={kind} />;
}
