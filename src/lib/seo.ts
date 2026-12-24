import { site } from "@/data/site";
import type { Branch } from "@/types";
import type { Metadata } from "next";
import { pageSearchCopy } from "./search-copy";

export const siteOrigin = "https://www.ellasaesthetics.pk";

export const publicRoutes = [
  "/", "/about", "/book", "/contact", "/faq", "/gallery",
  "/locations", "/blog", "/testimonials", "/reels", "/site-map", "/services", "/privacy-policy", "/terms-and-conditions",
] as const;

export function pageCanonical(path: string): Pick<Metadata, "alternates"> {
  return { alternates: { canonical: new URL(path, siteOrigin) } };
}

/** Match the actual page topic in search, social previews and canonical links. */
export function pageSeo(path: string): Metadata {
  const copy = pageSearchCopy[path];
  if (!copy) throw new Error(`Search metadata missing for ${path}`);
  const url = new URL(path, siteOrigin).href;
  const title = copy.title.includes("Ella’s Aesthetics")
    ? copy.title
    : `${copy.title} | ${site.name}`;
  return {
    ...pageCanonical(path),
    title: { absolute: title },
    description: copy.description,
    openGraph: { title, description: copy.description, url, siteName: site.name, type: path.startsWith("/blog/") ? "article" : "website" },
    twitter: { card: "summary", title, description: copy.description },
  };
}

const organizationId = `${siteOrigin}/#organization`;

export function homeStructuredData() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: site.name,
        url: `${siteOrigin}/`,
        logo: `${siteOrigin}/media/ellas-logo-square.png`,
        sameAs: [site.instagramUrl],
      },
      {
        "@type": "WebSite",
        "@id": `${siteOrigin}/#website`,
        url: `${siteOrigin}/`,
        name: site.name,
        publisher: { "@id": organizationId },
      },
    ],
  };
}

const multanSocialProfiles = [
  "https://www.instagram.com/ellas_aesthetics_multan/",
  "https://www.facebook.com/p/Ellas-Aesthetics-61572349804503/",
  "https://www.youtube.com/@EllasAestheticsclinic",
];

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
    parentOrganization: { "@id": organizationId },
    sameAs: branch.slug === "multan" ? multanSocialProfiles : [branch.igUrl],
    ...(branch.slug === "multan" ? {
      openingHoursSpecification: {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        opens: "11:00",
        closes: "22:00",
      },
    } : {}),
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
