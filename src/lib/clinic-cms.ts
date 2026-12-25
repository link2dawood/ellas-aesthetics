export const cmsBranches = ["Multan", "Karachi", "Bahawalpur"] as const;
export const cmsTemplates = {
  "contact-hours": "Please contact our clinic to confirm opening hours before your visit.",
  "appointment-requests": "Contact our clinic to discuss booking a consultation.",
  "visit-information": "Visit our branch page for directions and contact details.",
  "faq-book": "How do I request a consultation? Contact the clinic or use the appointment page to send your request.",
  "faq-visit": "Where can I find directions? Choose your branch to view directions and contact details.",
  "laser-consultation": "Laser hair removal: ask the clinic about consultation, suitability, preparation and aftercare before booking.",
  "hydrafacial-consultation": "HydraFacial: ask the clinic about consultation, suitability, preparation and aftercare before booking.",
} as const;
export const cmsSections = {notice:["contact-hours","appointment-requests","visit-information"],faq:["faq-book","faq-visit"],"treatment-summary":["laser-consultation","hydrafacial-consultation"]} as const;
export type ClinicNotice = { section: keyof typeof cmsSections; branch: typeof cmsBranches[number]; template: keyof typeof cmsTemplates };
export function isNotice(value: unknown): value is ClinicNotice {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return cmsBranches.some(b => b === row.branch) && typeof row.template === "string" && typeof row.section === "string" && Object.hasOwn(cmsSections,row.section) && (cmsSections[row.section as keyof typeof cmsSections] as readonly string[]).includes(row.template);
}
