import type { Metadata } from "next";

export const siteOrigin = "https://www.ellasaesthetics.pk";

export const publicRoutes = [
  "/", "/about", "/book", "/contact", "/gallery",
  "/locations", "/reels", "/services",
] as const;

export function pageCanonical(path: string): Pick<Metadata, "alternates"> {
  return { alternates: { canonical: new URL(path, siteOrigin) } };
}
