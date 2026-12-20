export const site = {
  name: "Ella's Aesthetics",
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
  { href: "/services", label: "Services & prices" },
] as const;

/** Home hero slides — three rotating offers. */
export const heroSlides = [
  {
    eyebrow: "Laser hair removal",
    title: "Full body laser now Rs 6,000",
    body: "Regular price Rs 30,000. Full face from Rs 1,500 and beard line from Rs 1,200, at all three branches.",
    primary: { label: "Book now", href: "#book" },
    secondary: { label: "See laser prices", href: "/treatments/laser" },
    image: "/images/laser.jpg",
    alt: "Laser hair removal treatment with protective eyewear",
  },
  {
    eyebrow: "PRP & regeneration",
    title: "Face PRP & microneedling, Rs 4,000",
    body: "PRP, PDRN and exosome treatments for skin and hair, planned after a free consultation.",
    primary: { label: "Book consultation", href: "#book" },
    secondary: { label: "See PRP prices", href: "/treatments/prp" },
    image: "/images/injectables.jpg",
    alt: "Injectable skin treatment by a gloved practitioner",
  },
  {
    eyebrow: "HydraFacial",
    title: "HydraFacial from Rs 2,000",
    body: "From a quick 6-step facial to our 17-step and Signature facials. Open 11:00 AM – 10:00 PM.",
    primary: { label: "Book a facial", href: "#book" },
    secondary: { label: "Find a branch", href: "#locations" },
    image: "/images/facial.jpg",
    alt: "Hydrating facial treatment",
  },
] as const;

/**
 * Review placeholders. The source site ships these as explicit placeholders —
 * replace the text with real Google reviews before going live.
 */
export const reviewPlaceholders = [
  { quote: "[Paste a real Google review here: the client's own words]", author: "[Reviewer name]" },
  { quote: "[Paste a real Google review here: the client's own words]", author: "[Reviewer name]" },
  { quote: "[Paste a real Google review here: the client's own words]", author: "[Reviewer name]" },
] as const;

export const instagramReels = [
  { handle: "@ellas_aesthetics_karachi", caption: "Ella's Aesthetics Karachi", url: "https://www.instagram.com/ellas_aesthetics_karachi" },
  { handle: "@mariaa_h_a", caption: "Client visit", url: "https://www.instagram.com/mariaa_h_a" },
  { handle: "@marjan.abro", caption: "Client visit", url: "https://www.instagram.com/marjan.abro" },
  { handle: "@s.zehraofficial", caption: "Client visit", url: "https://www.instagram.com/s.zehraofficial" },
] as const;

/** The three process steps shown on every treatment page. */
export const treatmentSteps = [
  { title: "1. Consultation", body: "We assess your skin and goals, then agree a plan and a price before anything starts." },
  { title: "2. Treatment", body: "Your session is carried out by our trained team, with aftercare explained as we go." },
  { title: "3. Aftercare", body: "You leave with clear aftercare advice and a follow-up plan for your next session." },
] as const;

export const treatmentFaqs = [
  { q: "Do I need a consultation first?", a: "Yes. Every new client starts with a consultation so the plan fits your skin and your goals. Consultations are free for new clients." },
  { q: "How many sessions will I need?", a: "It depends on the treatment and your skin. We give you a realistic number at your consultation rather than a fixed promise." },
  { q: "Are the offer prices available at every branch?", a: "Yes. The prices shown apply at Multan, Karachi and Bahawalpur." },
  { q: "How do I book?", a: "Send the booking form on this page, message us on WhatsApp, or call your nearest branch between 11 AM and 10 PM." },
] as const;
