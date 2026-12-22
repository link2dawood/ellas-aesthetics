import { branchSlugs, getBranch } from "@/data/branches";

export const localTreatmentSlugs = ["laser", "hydrafacial"] as const;

export const localTreatmentContent = {
  laser: {
    name: "Laser Hair Removal",
    visit: "Discuss the area you want treated, how you currently remove hair, and whether you have had laser treatment before. Ask the clinician how your skin tone and hair colour affect suitability and what results are realistic for you.",
    preparation: "Tell the clinician about recent tanning, medicines and skin reactions. Ask when to stop waxing or plucking and whether to shave before the visit. Follow the clinic’s instructions rather than guessing.",
    aftercare: "Before leaving, ask for instructions on sun protection, expected short-term skin changes and who to contact if your skin reacts unexpectedly. Ask how the clinic decides when to review progress.",
    source: "https://www.aad.org/public/cosmetic/hair-removal/laser-hair-removal-faqs",
    sourceLabel: "American Academy of Dermatology: laser hair removal",
  },
  hydrafacial: {
    name: "HydraFacial",
    visit: "Ask the clinic which Signature or multi-step facial options it offers and what each includes. Clarify how the cleansing, exfoliation and hydration steps can be adjusted for your skin, and whether any optional additions are suitable.",
    preparation: "Mention sensitivity, allergies, active irritation and recent facial treatments before choosing a facial. Bring the names of products currently used on your skin so the clinician can advise which to continue or pause.",
    aftercare: "Ask what to use on your skin afterward and when to resume any exfoliants or other active products. Ask which reactions warrant a call to the clinic.",
    source: null,
    sourceLabel: null,
  },
} as const;

const arrival = {
  multan: "On Bosan Road, use Chungi No. 6 and Mashallah Electronics as landmarks for the clinic in North Gulgasht Colony.",
  karachi: "In DHA Phase II Extension, head to 11th Commercial Street near Khayaban-e-Ittehad and look for 100-C.",
  bahawalpur: "Head to Dubai Chowk in Sadiq Colony and look beside 14 Street Pizza.",
} as const;

export function isLocalTreatment(slug: string): slug is keyof typeof localTreatmentContent {
  return localTreatmentSlugs.some((item) => item === slug);
}

export function getLocalTreatment(slug: string, city: string) {
  const branch = getBranch(city);
  if (!branch || !isLocalTreatment(slug)) return undefined;
  return { branch, content: localTreatmentContent[slug], arrival: arrival[branch.slug] };
}

export const localTreatmentRoutes = localTreatmentSlugs.flatMap((slug) =>
  branchSlugs.map((city) => ({ slug, city, path: `/treatments/${slug}/${city}` })),
);
