import { articles } from "@/data/articles";
import { localTreatmentRoutes } from "@/data/local-treatments";
import type { MetadataRoute } from "next";
import { branchSlugs } from "@/data/branches";
import { treatmentSlugs } from "@/data/treatments";
import { publicRoutes, siteOrigin } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...publicRoutes,
    ...articles.map(article => `/blog/${article.slug}`),
    ...localTreatmentRoutes.map(({ path }) => path),
    ...branchSlugs.map(slug => `/branches/${slug}`),
    ...treatmentSlugs.map(slug => `/treatments/${slug}`),
  ].map(path => ({ url: new URL(path, siteOrigin).href }));
}
