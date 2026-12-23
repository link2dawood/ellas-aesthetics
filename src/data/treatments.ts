import type { Treatment, TreatmentSlug } from "@/types";

export const treatments: Record<TreatmentSlug, Treatment> = {
  laser: {
    slug: "laser",
    approvedImage: {
      src: "/media/treatments/ellas-laser.webp",
      alt: "A gloved hand holding a laser hair removal handpiece beside a model wearing protective glasses.",
      position: "center 50%",
      illustrative: true,
    },
    name: "Laser Hair Removal",
    category: "Laser",
    icon: "laser",
    lead: "Laser hair reduction for the full body, face, beard line or a single area.",
    items: [
      { name: "Full Body Laser" },
      { name: "Full Face Laser" },
      { name: "Per Part Laser" },
      { name: "Beard Line Laser" },
    ],
  },
  carbon: {
    slug: "carbon",
    approvedImage: {
      src: "/media/treatments/ellas-carbon.webp",
      alt: "Carbon laser treatment illustration with protective goggles and carbon applied to the face.",
      position: "center 50%",
      illustrative: true,
    },
    name: "Carbon Laser",
    category: "Laser",
    icon: "laser",
    lead: "Targeted carbon laser sessions for selected areas of the face and body.",
    items: [
      { name: "Face Carbon" },
      { name: "Hand Carbon" },
      { name: "Feet Carbon" },
      { name: "Neck Carbon" },
      { name: "Knuckles Carbon" },
      { name: "Lip Carbon" },
      { name: "Arm Carbon" },
    ],
  },
  hydrafacial: {
    slug: "hydrafacial",
    approvedImage: {
      src: "/media/treatments/ellas-hydrafacial.webp",
      alt: "A facial treatment handpiece above a model’s forehead.",
      position: "center 50%",
      illustrative: true,
    },
    name: "HydraFacial",
    category: "Skin",
    icon: "facial",
    lead: "Multi-step facials that cleanse, exfoliate and hydrate, from 6 to 17 steps.",
    items: [
      { name: "Signature Facial" },
      { name: "17 Step Facial" },
      { name: "14 Step Facial" },
      { name: "12 Step Facial" },
      { name: "6 Step Facial" },
      { name: "High Frequency Facial" },
    ],
  },
  peels: {
    slug: "peels",
    approvedImage: {
      src: "/media/treatments/peels.webp",
      alt: "A dropper and bowl during skincare preparation.",
      position: "center 59%",
      illustrative: true,
    },
    name: "Chemical Peels",
    category: "Skin",
    icon: "skin",
    lead: "Targeted peels for pigmentation, acne, dullness and uneven skin tone.",
    items: [
      { name: "Chemical Peel for Pigmentation" },
      { name: "Chemical Peel for Acne" },
      { name: "Melanopeel" },
      { name: "Glutathione Peel" },
      { name: "Brightening / Whitening Peel" },
      { name: "Comedopeel" },
      { name: "Biore Peel" },
    ],
  },
  prp: {
    slug: "prp",
    approvedImage: {
      src: "/media/treatments/ellas-prp.webp",
      alt: "A microneedling handpiece held beside a model’s cheek.",
      position: "center 50%",
      illustrative: true,
    },
    name: "PRP & Regeneration",
    category: "Skin",
    icon: "prp",
    lead: "PRP, PDRN, exosome and microneedling treatments for skin and hair.",
    items: [
      { name: "Face PRP & Microneedling" },
      { name: "Face PRP with Mesotherapy" },
      { name: "Subcision" },
      { name: "Hair / Scalp PRP" },
      { name: "Scalp PRP with Biotin" },
      { name: "Hair Exosomes" },
      { name: "PRGF" },
      { name: "PDT Therapy" },
      { name: "PDRN Hair" },
      { name: "PDRN Face" },
    ],
  },
  fillers: {
    slug: "fillers",
    approvedImage: {
      src: "/media/treatments/fillers.webp",
      alt: "Gloved hands holding cosmetic-treatment vials.",
      position: "center 66%",
      illustrative: true,
    },
    name: "Fillers, Botox & Threads",
    category: "Injectables",
    icon: "prp",
    lead: "Botox, fillers, lip tinting and PDO thread lifts by our doctors.",
    items: [
      { name: "Bio Fillers" },
      { name: "Lip Fillers" },
      { name: "Lip Tinting" },
      { name: "PDO Threads" },
      { name: "Botox" },
      { name: "Baby Botox" },
    ],
  },
  drips: {
    slug: "drips",
    approvedImage: {
      src: "/media/treatments/ellas-drips.webp",
      alt: "An arm with a secured IV cannula.",
      position: "center 50%",
      illustrative: true,
    },
    name: "Drips",
    category: "Wellness",
    icon: "skin",
    lead: "Discuss the clinic’s IV options and suitability with a clinician.",
    items: [
      { name: "Vitamin C Drip" },
      { name: "Whitening Drip" },
      { name: "Energy Booster Drip" },
      { name: "Bio Rae Drip" },
    ],
  },
  fat: {
    slug: "fat",
    approvedImage: {
      src: "/media/treatments/fat.webp",
      alt: "Hands holding a measuring tape around a clothed waist.",
      position: "center 50%",
      illustrative: true,
    },
    name: "Fat Dissolving",
    category: "Wellness",
    icon: "skin",
    lead: "Consultation about body-contouring procedures, suitability and alternatives.",
    items: [
      { name: "Lemon Bottle" },
      { name: "Slimming Drip" },
    ],
  },
  other: {
    slug: "other",
    approvedImage: {
      src: "/media/treatments/ellas-other.webp",
      alt: "A skin treatment handpiece beside a model’s mole.",
      position: "center 50%",
      illustrative: true,
    },
    name: "Other Treatments",
    category: "Injectables",
    icon: "prp",
    lead: "Mole removal, keloid treatment, AMI Eyes and hand rejuvenation.",
    items: [
      { name: "Mole Removal" },
      { name: "AMI Eyes" },
      { name: "Keloid Treatment" },
      { name: "Hand Rejuvenation" },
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
  "Consultation",
  ...treatmentList.flatMap((t) => t.items.map((i) => `${i.name}`)),
];
