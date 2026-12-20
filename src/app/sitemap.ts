import type { MetadataRoute } from "next";
import { branchSlugs } from "@/data/branches";
import { treatmentSlugs } from "@/data/treatments";
import { publicRoutes, siteOrigin } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...publicRoutes,
    ...branchSlugs.map(slug => `/branches/${slug}`),
    ...treatmentSlugs.map(slug => `/treatments/${slug}`),
  ].map(path => ({ url: new URL(path, siteOrigin).href }));
}
