import { pageSearchCopy } from "./search-copy";
import { branchList } from "@/data/branches";
import { faqSections } from "@/data/faqs";
import { articles } from "@/data/articles";
import { treatmentList } from "@/data/treatments";
import { treatmentGuides } from "@/data/treatment-guides";
import { reviewSnapshot, reviewSnapshotDate, reviewTotals } from "@/data/testimonials";
import { site } from "@/data/site";

export type PublicSearchResult = { title: string; url: string; description: string };
export const PUBLIC_SEARCH_ORIGIN = "https://www.ellasaesthetics.pk";
export const PUBLIC_SEARCH_MAX_QUERY = 160;

const records: PublicSearchResult[] = Object.entries(pageSearchCopy).map(([path, copy]) => ({
  ...copy,
  url: new URL(path, PUBLIC_SEARCH_ORIGIN).href,
}));
export const publicPageCount = records.length;

// These are the same public details rendered on the branch and treatment pages.
for (const branch of branchList) {
  const record = records.find(r => r.url === PUBLIC_SEARCH_ORIGIN + "/branches/" + branch.slug);
  if (record) record.description += " Address: " + branch.addr + ", Pakistan. Local phone: " +
    branch.phone + ". " + (branch.main ? "Listed hours: " + site.hours + " daily. " : "") +
    "Confirm appointment times and procedure availability directly with the clinic.";
}

for (const treatment of treatmentList) {
  const record = records.find(r => r.url === PUBLIC_SEARCH_ORIGIN + "/treatments/" + treatment.slug);
  if (record) record.description += " Listed consultation options: " +
    treatment.items.map(item => item.name).join(", ") +
    ". Discuss suitability, risks and availability with the clinician.";
}

for (const article of articles) {
  const record = records.find(r => r.url === PUBLIC_SEARCH_ORIGIN + "/blog/" + article.slug);
  if (record) record.description += " Topics: " + article.sections.map(section => section.heading).join("; ") + ".";
}

const trustRecord = records.find(record => record.url === PUBLIC_SEARCH_ORIGIN + "/testimonials");
if (trustRecord) trustRecord.description += ` Established ${site.established}. Google Maps snapshot (${reviewSnapshotDate}): ${reviewTotals.reviews} reviews, including ${reviewTotals.fiveStarReviews} five-star reviews across the three branch listings. ${branchList.map(branch => `${branch.city}: ${reviewSnapshot[branch.slug].rating}/5 from ${reviewSnapshot[branch.slug].count} reviews`).join("; ")}. These are review entries, not unique patients or clinical outcomes.`;

const faqRecords: PublicSearchResult[] = faqSections.flatMap(section => section.items.map(([question, answer]) => ({
  title: question,
  description: answer,
  url: new URL("/faq#" + section.id, PUBLIC_SEARCH_ORIGIN).href,
})));

const guideRecords: PublicSearchResult[] = treatmentList.flatMap(treatment => treatmentGuides[treatment.slug].sections.map(section => ({
  title: `${treatment.name}: ${section.heading}`,
  description: section.body,
  url: new URL(`/treatments/${treatment.slug}#consultation-guide`, PUBLIC_SEARCH_ORIGIN).href,
})));

const stopWords = new Set(("a an about and are at be by can could did do does for from had has have how i in is it me my of on or our should that the their them this to was we were what when where which who will with would you your please tell find get" ).split(" "));
function tokens(value: string): string[] {
  const normalized = value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").replace(/hydra[\s-]+facial/g, "hydrafacial").replace(/skin[\s-]+care/g, "skincare");
  return Array.from(new Set((normalized.match(/[\p{L}\p{N}]+/gu) ?? []).filter(word => word.length > 1 && !stopWords.has(word))));
}

const indexed = [...records, ...faqRecords, ...guideRecords].map((record, index) => ({
  record, index, title: new Set(tokens(record.title)),
  description: new Set(tokens(record.description)),
  path: new Set(tokens(new URL(record.url).pathname)),
}));

// Prefer words that distinguish pages from common site-wide language.
const weights = new Map<string, number>();
for (const item of indexed) {
  for (const word of new Set([...item.title, ...item.description, ...item.path])) {
    weights.set(word, (weights.get(word) ?? 0) + 1);
  }
}

function weight(word: string): number {
  return 1 + Math.log((indexed.length + 1) / ((weights.get(word) ?? 0) + 1));
}

export function isValidPublicSearchQuery(query: unknown): query is string {
  return typeof query === "string" && query.trim().length > 0 && query.length <= PUBLIC_SEARCH_MAX_QUERY && !/[\u0000-\u001f\u007f]/.test(query);
}

/** Read-only retrieval from published content. Never executes the query or returns it. */
export function searchPublicContent(query: string): PublicSearchResult[] {
  if (!isValidPublicSearchQuery(query)) return [];
  const words = tokens(query).slice(0, 24);
  if (!words.length) return [];
  const scored = indexed.map(item => {
    let hits = 0;
    let score = 0;
    for (const word of words) {
      const titleMatch = item.title.has(word);
      const pathMatch = item.path.has(word);
      const descriptionMatch = item.description.has(word);
      if (titleMatch || pathMatch || descriptionMatch) {
        hits++;
        score += weight(word) * ((titleMatch ? 4 : 0) + (pathMatch ? 1 : 0) + (descriptionMatch ? 1 : 0));
      }
    }
    // Coverage avoids single incidental hits dominating a multi-term query.
    return { ...item, score: score * (hits / words.length) ** 2 };
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score || a.index - b.index);

  const results: PublicSearchResult[] = [];
  const perSource = new Map<string, number>();
  for (const item of scored) {
    const key = item.record.url;
    if ((perSource.get(key) ?? 0) >= 2) continue;
    results.push({ ...item.record });
    perSource.set(key, (perSource.get(key) ?? 0) + 1);
    if (results.length === 10) break;
  }
  return results;
}

export function renderPublicSearchMarkdown(results: readonly PublicSearchResult[]): string {
  const safeTitle = (text: string) => text.replace(/[\\\[\]]/g, "\\$&");
  return [
    "# Search results",
    "",
    "Matching information from the published Ella’s Aesthetics website. Confirm treatment suitability, hours and appointment availability directly with the clinic.",
    "",
    ...results.flatMap(result => [
      "## [" + safeTitle(result.title) + "](" + result.url + ")",
      "",
      result.description,
      "",
    ]),
    ...(results.length ? [] : [
      "No matching published content was found. Try a treatment name, branch city, or a general clinic question.",
      "",
      "[Browse the website directory](" + PUBLIC_SEARCH_ORIGIN + "/site-map).",
      "",
    ]),
  ].join("\n");
}
