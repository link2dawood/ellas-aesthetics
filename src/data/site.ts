export const site = {
  name: "Ella's Aesthetics",
  established: "February 2025",
  tagline: "Advanced Aesthetic & Skin Care Clinic. Laser, PRP and facials.",
  hours: "11:00 AM – 10:00 PM",
  hoursShort: "11am – 10pm",
  mainPhone: "0300 0557102",
  mainWhatsApp: "923000557102",
  instagram: "ellas_aesthetics_pakistan",
  instagramUrl: "https://www.instagram.com/ellas_aesthetics_pakistan",
} as const;

export const timeSlots = [
  "11 AM – 2 PM",
  "2 PM – 5 PM",
  "5 PM – 8 PM",
  "8 PM – 10 PM",
] as const;

export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Treatments" },
] as const;

/** Home hero slides — three treatment introductions. */
export const heroSlides = [
  {
    eyebrow: "Laser hair removal",
    title: "Laser hair removal",
    body: "Explore full-body, full-face, beard-line and single-area sessions.",
    primary: { label: "Book now", href: "#book" },
    secondary: { label: "Explore laser hair removal", href: "/treatments/laser" },
  },
  {
    eyebrow: "PRP & regeneration",
    title: "Face PRP & microneedling",
    body: "PRP, PDRN and exosome treatments for skin and hair, discussed at your consultation.",
    primary: { label: "Book consultation", href: "#book" },
    secondary: { label: "Explore PRP treatments", href: "/treatments/prp" },
  },
  {
    eyebrow: "HydraFacial",
    title: "Explore HydraFacial",
    body: "From a quick 6-step facial to our 17-step and Signature facials. Ask your chosen clinic to confirm availability.",
    primary: { label: "Book a facial", href: "#book" },
    secondary: { label: "Find a branch", href: "#locations" },
  },
] as const;

export const instagramReels = [
  { handle: "@ellas_aesthetics_karachi", caption: "Ella's Aesthetics Karachi", url: "https://www.instagram.com/ellas_aesthetics_karachi" },
] as const;

/** The three process steps shown on every treatment page. */
export const treatmentSteps = [
  { title: "1. Consultation", body: "We assess your skin and goals, then discuss suitability, risks, and a plan before anything starts." },
  { title: "2. Treatment", body: "Your session is carried out by our trained team, with aftercare explained as we go." },
  { title: "3. Aftercare", body: "You leave with clear aftercare advice and a follow-up plan for your next session." },
] as const;

export const treatmentFaqs = [
  { q: "Do I need a consultation first?", a: "Yes. Every new client starts with a consultation so the plan fits your skin and your goals." },
  { q: "How many sessions will I need?", a: "It depends on the treatment and your skin. We give you a realistic number at your consultation rather than a fixed promise." },
  { q: "Can I choose a branch?", a: "Choose Multan, Karachi or Bahawalpur when booking. The team can confirm availability for your treatment." },
  { q: "How do I book?", a: "Send the booking form on this page, message us on WhatsApp, or call your nearest branch to confirm hours and availability." },
] as const;
