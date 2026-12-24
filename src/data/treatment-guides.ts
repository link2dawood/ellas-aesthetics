import type { TreatmentSlug } from "@/types";

type Guide = { title: string; sections: readonly { heading: string; body: string }[]; sources: readonly { href: string; label: string }[] };

// General patient education from the linked primary sources, not claims about individual results or local product authorizations.
export const treatmentGuides: Record<TreatmentSlug, Guide> = {
  laser: {
    title: "Planning laser hair reduction",
    sections: [
      { heading: "Choose an area, not a fixed session count", body: "Face, beard line, arms and larger body areas can respond differently. A clinician assesses hair pigment, skin tone and previous reactions before recommending a device and a course of sessions. Regrowth and maintenance may be possible; no permanent result is promised." },
      { heading: "Prepare for an assessment", body: "Tell the clinician about tanning, scarring, medications and how you normally remove hair. Ask for individual preparation instructions, eye protection and a written plan for skin care afterward." },
      { heading: "Understand the recovery plan", body: "Short-term discomfort, redness or swelling may occur, and burns, pigment changes or scarring are possible. Ask who to contact for unusual symptoms and what sun protection the clinician recommends." },
    ],
    sources: [{ href: "https://www.aad.org/public/cosmetic/hair-removal/laser-hair-removal-faqs", label: "American Academy of Dermatology: laser hair removal" }, { href: "https://www.aad.org/public/cosmetic/hair-removal/laser-hair-removal-preparation", label: "Preparing for laser hair removal" }],
  },
  carbon: {
    title: "Comparing Carbon Laser for different areas",
    sections: [
      { heading: "Face, hands or another area?", body: "Ella’s lists Carbon Laser options for the face, hands, feet, neck, knuckles, lips and arms. Describe the specific area and concern to the clinician rather than assuming all listed areas are suitable for you." },
      { heading: "Compare a laser procedure with a facial", body: "Ask how the carbon layer and laser are used, what the device is designed to do, how it differs from a non-laser facial and whether a gentler option is appropriate. Laser response depends on the skin and the device; marketing videos do not predict individual results." },
      { heading: "Discuss products and skin protection", body: "Bring a list of recent skin products, supplements and medicines, and mention previous pigment changes. Ask about precautions, recovery and follow-up for the particular area." },
    ],
    sources: [{ href: "https://www.aad.org/public/diseases/a-z/skin-conditions-lasers-treat", label: "American Academy of Dermatology: general laser treatment considerations" }],
  },
  hydrafacial: {
    title: "Choosing the right facial protocol",
    sections: [
      { heading: "Compare the steps, not only the number", body: "The service list includes Signature, 17-, 14-, 12- and 6-step facials and a high-frequency facial. Request a description of the selected cleansing, exfoliation and hydration steps and any extras before deciding." },
      { heading: "Consider sensitive or acne-prone skin", body: "Exfoliation is not suitable for everyone. Explain current skincare, active irritation, allergies and previous reactions so the clinician can advise whether to adapt, omit or postpone steps. Persistent acne or a rash may require a dermatologist rather than a cosmetic facial." },
      { heading: "Plan everyday skincare", body: "Ask which products to use after the visit, when to resume your normal routine and how to manage irritation. Gentle routine care and sun protection remain relevant between appointments." },
    ],
    sources: [{ href: "https://www.aad.org/public/everyday-care/skin-care-secrets/routine/safely-exfoliate-at-home", label: "American Academy of Dermatology: general exfoliation and skin sensitivity" }],
  },
  peels: {
    title: "Chemical peels: choosing depth and preparing for recovery",
    sections: [
      { heading: "Acne marks, pigmentation or texture", body: "These concerns may have different underlying causes. A skin assessment should establish what a peel is intended to address, including whether a separate dermatology evaluation or an alternative would be more suitable." },
      { heading: "Ask about skin tone and downtime", body: "Peel depth affects both recovery and complication risk. Someone prone to dark marks after irritation should discuss pigment-change risks with an appropriately trained clinician experienced with their skin tone. Do not choose a peel purely by its label or strength." },
      { heading: "Plan aftercare before deciding", body: "Ask for instructions on skin care, sun protection, makeup and follow-up. A medium or deep peel has a different recovery course from a mild peel. Avoid self-administering professional-strength peels and seek medical assessment for a severe reaction." },
    ],
    sources: [{ href: "https://www.aad.org/public/cosmetic/younger-looking/chemical-peels-preparation", label: "American Academy of Dermatology: preparation" }, { href: "https://www.aad.org/public/cosmetic/younger-looking/chemical-peels-faqs", label: "Chemical peel recovery and risks" }],
  },
  prp: {
    title: "PRP for hair and skin: what to ask before choosing",
    sections: [
      { heading: "Hair concerns need an underlying assessment", body: "Hair loss can have different causes. Ask for an assessment of the pattern and possible cause before choosing scalp PRP, hair mesotherapy or a combined procedure. The evidence and expected outcome depend on the condition." },
      { heading: "Distinguish PRP from microneedling", body: "PRP uses blood-derived platelets, while microneedling uses a device to create tiny skin punctures. Ask which procedure or combination is proposed. The US FDA has not evaluated microneedling devices for safe and effective delivery of PRP into the skin; discuss the evidence and local authorization." },
      { heading: "Check procedure safety and follow-up", body: "Ask how blood samples are handled, how equipment is hygienically managed and how single-use needle cartridges are used. Discuss risks, recovery and how progress will be reviewed instead of expecting guaranteed hair growth or skin changes." },
    ],
    sources: [{ href: "https://www.aad.org/public/diseases/hair-loss/treatment/diagnosis-treat", label: "American Academy of Dermatology: hair loss diagnosis and treatment" }, { href: "https://www.fda.gov/medical-devices/aesthetic-cosmetic-devices/microneedling-devices", label: "FDA: microneedling device safety" }],
  },
  fillers: {
    title: "Injectables and threads: informed decision-making",
    sections: [
      { heading: "These procedures have different purposes", body: "A filler adds volume in a selected area, while botulinum toxin and PDO threads work differently. Ask the clinician to explain why the proposed procedure fits your concern and whether not treating it is a reasonable option." },
      { heading: "Verify the product and practitioner", body: "Ask the clinician for their relevant training, the exact product, intended use, labeling, local authorization and follow-up plan. The safety of a product in one area or combination does not establish safety for other uses." },
      { heading: "Know when to seek urgent help", body: "Fillers can have serious vascular complications. Seek immediate medical attention for unusual or severe pain, unusual pale or bluish skin near an injection site, vision changes or stroke-like symptoms. Ask the practitioner about the emergency plan before undergoing treatment." },
    ],
    sources: [{ href: "https://www.fda.gov/medical-devices/aesthetic-cosmetic-devices/dermal-fillers-soft-tissue-fillers", label: "FDA: dermal filler risks and patient guidance" }],
  },
  drips: {
    title: "Questions to ask before an IV drip consultation",
    sections: [
      { heading: "Establish a medical reason", body: "An intravenous infusion is not ordinary skin care. Ask a qualified health professional whether there is a medical reason for treatment, whether less invasive alternatives are appropriate and what evidence supports the proposed ingredients for your concern." },
      { heading: "Check formulation and product source", body: "Ask for the exact ingredients, their intended intravenous use and applicable local authorization. Discuss product sourcing, sterile preparation and medical supervision. The US FDA has warned about harmful contamination of some compounded injectable glutathione products; dietary supplement ingredients must not be assumed suitable for injection." },
      { heading: "Discuss individual health risks", body: "Tell your clinician about medicines, allergies and medical conditions before deciding. Ask about adverse reactions, monitoring and emergency arrangements. Do not use an unverified infusion as a substitute for medical assessment." },
    ],
    sources: [{ href: "https://www.fda.gov/drugs/human-drug-compounding/fda-highlights-concerns-using-dietary-ingredient-glutathione-compound-sterile-injectables", label: "FDA: safety concerns for compounded sterile glutathione injectables" }],
  },
  fat: {
    title: "Body contouring: clarify the goal and the product",
    sections: [
      { heading: "Contour-related concerns versus weight management", body: "Discuss the area of concern and your realistic goal with a qualified clinician. Ask whether a cosmetic consultation or separate medical weight-management advice is appropriate; localized contour procedures are not a substitute for overall health care." },
      { heading: "Check the proposed injection", body: "Ask for the product name, its intended use, applicable authorization in Pakistan, the practitioner's expertise and alternatives. Do not assume that an authorization in one body area or country applies to another." },
      { heading: "Understand possible harm", body: "The US FDA has reported serious infections, scarring and painful nodules from unapproved fat-dissolving injections. Do not buy or inject these yourself. Ask how a reaction is managed and seek medical advice if symptoms develop." },
    ],
    sources: [{ href: "https://www.fda.gov/drugs/buying-using-medicine-safely/using-fat-dissolving-injections-are-not-fda-approved-can-be-harmful", label: "FDA: risks of unapproved fat-dissolving injections" }],
  },
  other: {
    title: "Skin marks, raised scars and other concerns",
    sections: [
      { heading: "When a skin mark needs medical assessment", body: "A new, growing, bleeding or otherwise changing mole or spot should be assessed promptly by a qualified dermatologist. Do not treat a concerning lesion as a purely cosmetic issue or attempt home removal." },
      { heading: "Describe the history of a scar", body: "For an existing raised scar or suspected keloid, tell the practitioner when it appeared, whether it has changed and what prior procedures you have had. Ask what evaluation is appropriate before discussing possible treatment." },
      { heading: "Decide after a diagnosis", body: "Ask whether a lesion requires examination or testing and who can provide that assessment. Cosmetic removal may be inappropriate until a medical cause has been excluded." },
    ],
    sources: [{ href: "https://www.aad.org/public/diseases/a-z/moles-treatment", label: "American Academy of Dermatology: mole diagnosis and treatment" }, { href: "https://www.aad.org/public/diseases/a-z/when-is-a-mole-a-problem", label: "When a mole needs evaluation" }],
  },
};
