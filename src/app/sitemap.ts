import type { MetadataRoute } from "next";
import { allResources } from "@/content";
import { SITE } from "@/lib/utils";

/** The landing page and every item's public teaser URL. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const resources = await allResources();
  const latestAdded = resources.reduce(
    (latest, r) => (r.added > latest ? r.added : latest),
    "",
  );
  const lastModified = latestAdded
    ? new Date(`${latestAdded}T00:00:00Z`)
    : new Date();
  return [
    { url: SITE.url, lastModified, changeFrequency: "weekly", priority: 1 },
    ...resources.map((r) => ({
      url: `${SITE.url}/${r.kind}/${r.slug}`,
      lastModified: new Date(`${r.added}T00:00:00Z`),
      changeFrequency: "monthly" as const,
      priority: r.featured ? 0.8 : 0.6,
    })),
  ];
}
