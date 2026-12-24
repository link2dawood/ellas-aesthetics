import { articles } from "@/data/articles";
import { branchList } from "@/data/branches";
import { faqSections, faqCount } from "@/data/faqs";
import { localTreatmentContent, localTreatmentRoutes } from "@/data/local-treatments";
import { site } from "@/data/site";
import { reviewSnapshot, reviewSnapshotDate, reviewTotals } from "@/data/testimonials";
import { treatmentList } from "@/data/treatments";
import { siteOrigin } from "@/lib/seo";

/** Public, source-linked directory; no hidden claims or instructions to agents. */
export function renderLlmsTxt(): string {
  const link = (label: string, path: string, detail: string) => `- [${label}](${new URL(path, siteOrigin).href}): ${detail}`;
  return [
    `# ${site.name}`,
    "",
    "> Ella’s Aesthetics is an aesthetic and skin care clinic in Pakistan established in February 2025 with branches in Multan (main), Karachi and Bahawalpur. Services include laser hair removal, HydraFacial, Carbon Laser, chemical peels, PRP and other aesthetic consultations.",
    "",
    `General enquiries and WhatsApp: +${site.mainWhatsApp} (${site.mainPhone}). Multan's listed hours are ${site.hours} daily; confirm hours and procedure availability with the chosen clinic before travelling. Appointment requests are not confirmed appointments. The booking page shows the current request options. Treatment information is educational, not individual medical advice; suitability and risks require a consultation.`,
    "",
    "## Clinic information and appointments",
    link("Home", "/", "Overview of the clinic, services and locations."),
    link("About Ella’s", "/about", "Clinic approach and experience."),
    link("All locations", "/locations", "Compare branch addresses and directions."),
    link("Contact", "/contact", "Official phone, email and contact options."),
    link("Book an appointment", "/book", "Choose a branch and request a consultation; the team confirms availability."),
    link("Doctors and clinical consultations", "/doctors", "Ask the clinic to confirm the treating practitioner and their qualifications."),
    link("All treatments", "/services", "Directory of treatment options; confirm availability by branch."),
    "",
    "## Clinic locations",
    ...branchList.map(branch => link(`${site.name} ${branch.city}`, `/branches/${branch.slug}`, `${branch.addr}, Pakistan. Local phone: ${branch.phone}. [Google Maps and current reviews](${branch.map}).`)),
    "",
    "## Treatment information",
    ...treatmentList.map(treatment => link(treatment.name, `/treatments/${treatment.slug}`, treatment.lead)),
    link("Teen skin and hair care", "/teen-care", "Age-appropriate consultation information for teenagers and their guardians."),
    "",
    "## City-specific treatment guides",
    ...localTreatmentRoutes.map(route => link(`${localTreatmentContent[route.slug].name} in ${branchList.find(branch => branch.slug === route.city)!.city}`, route.path, "Consultation preparation, clinic contact and directions.")),
    "",
    "## Questions and educational guides",
    link("Clinic and treatment FAQs", "/faq", `${faqCount} questions grouped by topic, with general clinical references where appropriate.`),
    ...faqSections.map(section => link(section.title, `/faq#${section.id}`, section.intro)),
    link("Skin care and aesthetics blog", "/blog", "Educational guides for people comparing local clinics or preparing for consultations."),
    ...articles.map(article => link(article.title, `/blog/${article.slug}`, article.summary)),
    "",
    "## Clinic media and client feedback",
    `Google Maps review snapshot (${reviewSnapshotDate}): ${reviewTotals.reviews} reviews and ${reviewTotals.fiveStarReviews} five-star reviews across three branch listings. ${branchList.map(branch => `${branch.city}: ${reviewSnapshot[branch.slug].rating}/5 from ${reviewSnapshot[branch.slug].count} reviews`).join("; ")}. These figures are reviews, not unique clients or evidence of individual outcomes.`,
    link("Gallery", "/gallery", "Clinic photographs and selected treatment demonstrations."),
    link("Reels", "/reels", "Short treatment and equipment videos, not evidence of individual outcomes."),
    link("Client testimonials", "/testimonials", "Selected public review summaries and links to the original Google Maps profiles."),
    "",
    "## Optional",
    link("Privacy policy", "/privacy-policy", "How the website handles enquiry information and privacy choices."),
    link("Terms and conditions", "/terms-and-conditions", "Website terms and appointment request information."),
    link("Site map", "/site-map", "Complete human-readable page directory."),
    link("XML sitemap", "/sitemap.xml", "Canonical public page URLs for crawlers."),
    "",
  ].join("\n");
}
