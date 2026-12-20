import type { Treatment, TreatmentSlug } from "@/types";

export const treatments: Record<TreatmentSlug, Treatment> = {
  laser: {
    slug: "laser",
    name: "Laser Hair Removal",
    category: "Laser",
    icon: "laser",
    image: "/images/laser.jpg",
    position: "center",
    lead: "Laser hair reduction for the full body, face, beard line or a single area.",
    from: "Rs 1,200",
    items: [
      { name: "Full Body Laser", regular: "Rs 30,000", offer: "Rs 6,000", save: "80%" },
      { name: "Full Face Laser", regular: "Rs 7,500", offer: "Rs 1,500", save: "80%" },
      { name: "Per Part Laser", regular: "Rs 10,000", offer: "Rs 2,000", save: "80%" },
      { name: "Beard Line Laser", regular: "Rs 6,000", offer: "Rs 1,200", save: "80%" },
    ],
  },
  carbon: {
    slug: "carbon",
    name: "Carbon Laser",
    category: "Laser",
    icon: "laser",
    image: "/images/laser.jpg",
    position: "70% center",
    lead: "Carbon laser sessions to deep-clean, brighten and even out skin on the face and body.",
    from: "Rs 1,000",
    items: [
      { name: "Face Carbon", regular: "Rs 6,000", offer: "Rs 3,000", save: "50%" },
      { name: "Hand Carbon", regular: "Rs 4,000", offer: "Rs 2,000", save: "50%" },
      { name: "Feet Carbon", regular: "Rs 4,000", offer: "Rs 2,000", save: "50%" },
      { name: "Neck Carbon", regular: "Rs 4,000", offer: "Rs 2,000", save: "50%" },
      { name: "Knuckles Carbon", regular: "Rs 2,000", offer: "Rs 1,000", save: "50%" },
      { name: "Lip Carbon", regular: "Rs 3,000", offer: "Rs 1,500", save: "50%" },
      { name: "Arm Carbon", regular: "Rs 10,000", offer: "Rs 5,000", save: "50%" },
    ],
  },
  hydrafacial: {
    slug: "hydrafacial",
    name: "HydraFacial",
    category: "Skin",
    icon: "facial",
    image: "/images/facial.jpg",
    position: "center",
    lead: "Multi-step facials that cleanse, exfoliate and hydrate, from 6 to 17 steps.",
    from: "Rs 2,000",
    items: [
      { name: "Signature Facial", regular: "Rs 16,000", offer: "Rs 8,000", save: "50%" },
      { name: "17 Step Facial", regular: "Rs 11,000", offer: "Rs 5,500", save: "50%" },
      { name: "14 Step Facial", regular: "Rs 9,000", offer: "Rs 4,500", save: "50%" },
      { name: "12 Step Facial", regular: "Rs 7,000", offer: "Rs 3,000", save: "57%" },
      { name: "6 Step Facial", regular: "Rs 5,000", offer: "Rs 2,000", save: "60%" },
      { name: "High Frequency Facial", regular: "Rs 7,000", offer: "Rs 3,500", save: "50%" },
    ],
  },
  peels: {
    slug: "peels",
    name: "Chemical Peels",
    category: "Skin",
    icon: "skin",
    image: "/images/peels.jpg",
    position: "center 30%",
    lead: "Targeted peels for pigmentation, acne, dullness and uneven skin tone.",
    from: "Rs 5,000",
    items: [
      { name: "Chemical Peel for Pigmentation", regular: "Rs 10,000", offer: "Rs 5,000", save: "50%" },
      { name: "Chemical Peel for Acne", regular: "Rs 10,000", offer: "Rs 5,000", save: "50%" },
      { name: "Melanopeel", regular: "Rs 12,000", offer: "Rs 6,000", save: "50%" },
      { name: "Glutathione Peel", regular: "Rs 12,000", offer: "Rs 6,000", save: "50%" },
      { name: "Brightening / Whitening Peel", regular: "Rs 12,000", offer: "Rs 6,000", save: "50%" },
      { name: "Comedopeel", regular: "Rs 12,000", offer: "Rs 6,000", save: "50%" },
      { name: "Biore Peel", regular: "Rs 24,000", offer: "Rs 12,000", save: "50%" },
    ],
  },
  prp: {
    slug: "prp",
    name: "PRP & Regeneration",
    category: "Skin",
    icon: "prp",
    image: "/images/injectables.jpg",
    position: "center 30%",
    lead: "PRP, PDRN, exosome and microneedling treatments for skin and hair.",
    from: "Rs 2,000",
    items: [
      { name: "Face PRP & Microneedling", regular: "Rs 8,000", offer: "Rs 4,000", save: "50%" },
      { name: "Face PRP with Mesotherapy", regular: "Rs 20,000", offer: "Rs 9,400", save: "53%" },
      { name: "Subcision", regular: "Rs 26,000", offer: "Rs 13,000", save: "50%" },
      { name: "Hair / Scalp PRP", regular: "Rs 8,000", offer: "Rs 3,500", save: "56%" },
      { name: "Scalp PRP with Biotin", regular: "Rs 15,000", offer: "Rs 8,000", save: "47%" },
      { name: "Hair Exosomes", regular: "Rs 120,000", offer: "Rs 60,000", save: "50%" },
      { name: "PRGF", regular: "Rs 9,000", offer: "Rs 4,500", save: "50%" },
      { name: "PDT Therapy", regular: "Rs 4,000", offer: "Rs 2,000", save: "50%" },
      { name: "PDRN Hair", regular: "Rs 40,000", offer: "Rs 20,000", save: "50%" },
      { name: "PDRN Face", regular: "Rs 40,000", offer: "Rs 20,000", save: "50%" },
    ],
  },
  fillers: {
    slug: "fillers",
    name: "Fillers, Botox & Threads",
    category: "Injectables",
    icon: "prp",
    image: "/images/injectables.jpg",
    position: "center 20%",
    lead: "Botox, fillers, lip tinting and PDO thread lifts by our doctors.",
    from: "Rs 6,000",
    items: [
      { name: "Bio Fillers", regular: "Rs 30,000", offer: "Rs 15,000", save: "50%" },
      { name: "Lip Fillers", regular: "Rs 70,000", offer: "Rs 35,000", save: "50%" },
      { name: "Lip Tinting", regular: "Rs 12,000", offer: "Rs 6,000", save: "50%" },
      { name: "PDO Threads", regular: "Rs 70,000", offer: "Rs 35,000", save: "50%" },
      { name: "Botox", regular: "Rs 60,000", offer: "Rs 30,000", save: "50%" },
      { name: "Baby Botox", regular: "Rs 30,000", offer: "Rs 15,000", save: "50%" },
    ],
  },
  drips: {
    slug: "drips",
    name: "Drips",
    category: "Wellness",
    icon: "skin",
    image: "/images/reception-evening.jpg",
    position: "center",
    lead: "Vitamin, energy and skin-brightening drips, given after a consultation.",
    from: "Rs 5,000",
    items: [
      { name: "Vitamin C Drip", regular: "Rs 10,000", offer: "Rs 5,000", save: "50%" },
      { name: "Whitening Drip", regular: "Rs 20,000", offer: "Rs 10,000", save: "50%" },
      { name: "Energy Booster Drip", regular: "Rs 16,000", offer: "Rs 8,000", save: "50%" },
      { name: "Bio Rae Drip", regular: "Rs 40,000", offer: "Rs 20,000", save: "50%" },
    ],
  },
  fat: {
    slug: "fat",
    name: "Fat Dissolving",
    category: "Wellness",
    icon: "skin",
    image: "/images/reception-arch.jpg",
    position: "70% center",
    lead: "Fat-dissolving treatments and slimming drips for body contouring.",
    from: "Rs 8,500",
    items: [
      { name: "Lemon Bottle", regular: "Rs 70,000", offer: "Rs 35,000", save: "50%" },
      { name: "Slimming Drip", regular: "Rs 17,000", offer: "Rs 8,500", save: "50%" },
    ],
  },
  other: {
    slug: "other",
    name: "Other Treatments",
    category: "Injectables",
    icon: "prp",
    image: "/images/reception-desk.jpg",
    position: "center 30%",
    lead: "Mole removal, keloid treatment, AMI Eyes and hand rejuvenation.",
    from: "Rs 2,000",
    items: [
      { name: "Mole Removal", regular: "Rs 7,000", offer: "Rs 2,000", save: "71%" },
      { name: "AMI Eyes", regular: "Rs 40,000", offer: "Rs 20,000", save: "50%" },
      { name: "Keloid Treatment", regular: "Rs 8,000", offer: "Rs 4,000", save: "50%" },
      { name: "Hand Rejuvenation", regular: "Rs 20,000", offer: "Rs 10,000", save: "50%" },
    ],
  },
};

export const treatmentSlugs: TreatmentSlug[] = [
  "laser", "carbon", "hydrafacial", "peels", "prp", "fillers", "drips", "fat", "other",
];

export const treatmentList: Treatment[] = treatmentSlugs.map((s) => treatments[s]);

export function getTreatment(slug: string): Treatment | undefined {
  return treatmentSlugs.includes(slug as TreatmentSlug)
    ? treatments[slug as TreatmentSlug]
    : undefined;
}

/** Flat list of every bookable item, used by the booking form's Treatment select. */
export const bookableTreatments: string[] = [
  "Free consultation",
  ...treatmentList.flatMap((t) => t.items.map((i) => `${i.name} (${i.offer})`)),
];
