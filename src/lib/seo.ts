import { site } from "@/data/site";
import type { Branch } from "@/types";
import type { Metadata } from "next";

export const siteOrigin = "https://www.ellasaesthetics.pk";

export const publicRoutes = [
  "/", "/about", "/book", "/contact", "/gallery",
  "/locations", "/reels", "/site-map", "/services", "/privacy-policy", "/terms-and-conditions",
] as const;

export function pageCanonical(path: string): Pick<Metadata, "alternates"> {
  return { alternates: { canonical: new URL(path, siteOrigin) } };
}

export function branchStructuredData(branch: Branch) {
  const url = new URL(`/branches/${branch.slug}`, siteOrigin).href;
  const suffix = `, ${branch.city} `;
  const delimiter = branch.addr.lastIndexOf(suffix);
  const suffixValue = delimiter >= 0 ? branch.addr.slice(delimiter + suffix.length) : "";
  const postcode = /^[0-9]{5}$/.test(suffixValue) ? suffixValue : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${url}#clinic`,
    name: site.name,
    url,
    telephone: branch.tel.replace(/^tel:/, ""),
    address: {
      "@type": "PostalAddress",
      streetAddress: postcode ? branch.addr.slice(0, delimiter) : branch.addr,
      addressLocality: branch.city,
      ...(postcode ? { postalCode: postcode } : {}),
      addressCountry: "PK",
    },
    hasMap: branch.map,
    ...(branch.photo && (!branch.photoCity || branch.photoCity === branch.city)
      ? { image: new URL(branch.photo, siteOrigin).href }
      : {}),
  };
}

export function breadcrumbStructuredData(
  section: { label: string; path: string },
  page: { label: string; path: string },
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { label: "Home", path: "/" },
      section,
      page,
    ].map(({ label, path }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: label,
      item: new URL(path, siteOrigin).href,
    })),
  };
}
