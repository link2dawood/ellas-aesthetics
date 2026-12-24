import type { Branch, TreatmentSlug } from "@/types";
export type PageQuestion = readonly [question:string,answer:string];
export type PageQuestions = readonly PageQuestion[];
export const pageFaqs = {
  home: [
    ["Where should I start if I am new to aesthetic care?", "Explore the treatment directory to understand the options, then choose a consultation to discuss your personal goals and suitability."],
    ["Can I learn about treatments before speaking to the team?", "Yes. Our treatment guides, clinic gallery and educational blog cover the procedures, considerations and questions to take to your consultation."],
    ["What experience does Ella’s bring to aesthetic care?", "Ella’s Aesthetics has more than five years of experience and three clinic locations. Ask your chosen branch about the relevant procedure-specific experience of the practitioner who will treat you."]
  ],
  about: [
    ["How does Ella’s help clients make an informed decision?", "Our consultation approach invites you to discuss your goals, alternatives, likely outcomes and risks before deciding whether to proceed."],
    ["Does five-plus years of clinic experience guarantee my individual results?", "No. Experience matters when choosing care, but individual outcomes depend on suitability, the procedure and other factors; ask the practitioner what is realistic for you."],
  ],
  contact: [
    ["What details should I include in my first enquiry?", "Include your preferred branch, the service you want to discuss, and a way to contact you. Keep the initial message brief and discuss private medical information directly with your clinician."],
    ["Who can answer a question about an existing treatment?", "Contact the clinic where you were treated and ask for the treating practitioner’s advice. For severe or rapidly worsening symptoms, seek urgent medical assessment rather than waiting for an online response."]
  ],
  book: [
    ["What happens if my preferred appointment time is unavailable?", "The clinic team can offer another time. Wait for the branch to confirm the details of your visit before arranging travel."],
    ["Do I need to send a second appointment request after an online receipt?", "No, a successful online request receipt means it has been submitted for review. If you use the WhatsApp option instead, send the prepared message to the clinic. Neither option independently confirms your appointment."],
    ["Can I ask questions before committing to a procedure?", "Yes. Request a consultation rather than committing to a particular service if you want to discuss options first."]
  ],
  locations: [
    ["How can I compare visits to the different Ella’s locations?", "Open each branch page to see its address, local call number and map. Check travel time and contact the branch to confirm availability for your preferred treatment."],
    ["What if I need special access or other arrangements before visiting?", "Call your chosen clinic in advance to ask about accessibility, assistance and any other practical arrangements."]
  ],
  services: [
    ["What if I am comparing several treatments for the same concern?", "A consultation can clarify the underlying concern and compare appropriate options, expected outcomes and risks. A more involved procedure is not necessarily more suitable."],
    ["Can I choose a treatment based only on its name?", "Treatment names can cover different products or protocols. Ask what is included in your chosen service, who performs it and how suitability is assessed."],
    ["What is the next step after browsing treatments?", "Select a consultation or the service you want to discuss, choose a branch and request an appointment. The clinic will confirm availability."]
  ],
  gallery: [
    ["What are treatment demonstrations meant to show?", "They illustrate selected procedures and the clinic environment. A video does not replace a consultation or indicate that the procedure is appropriate for every viewer."],
    ["Does a gallery image show what my own results will be?", "No. Images show particular settings or procedures, not a promise of an outcome for you. Ask your clinician about realistic expectations and limitations."]
  ],
  testimonials: [
    ["How should I interpret the testimonials on this website?", "The page displays selected excerpts or summaries of public Google Maps feedback. These describe individual experiences, not evidence of guaranteed treatment results."],
    ["Where can I check the most recent feedback for my particular branch?", "Choose your clinic on the testimonials page and follow its original Google Maps review link for the complete, current public reviews."]
  ],
  privacy: [
    ["How can I correct or ask about information I submitted?", "Use the privacy contact address listed on this page to request access, correction or deletion. Requests are reviewed by the clinic in light of applicable obligations."],
    ["Is optional analytics required to use the website?", "No. You can decline optional analytics and still navigate treatment information and contact or booking options."]
  ],
  terms: [
    ["Does reading a treatment page mean I have consented to treatment?", "No. Treatment information is educational; any decision requires a separate appropriate consultation and consent process."],
    ["Who should I contact if my appointment request needs changing?", "Contact the clinic listed in your request, explain which appointment you wish to change and wait for the team to confirm the amended details."]
  ],
  sitemap: [
    ["Where can I find a particular treatment or branch?", "Use the treatment and location lists above to open the relevant page, including local Laser Hair Removal and HydraFacial guides."],
    ["Where can I find recent educational content or clinic feedback?", "Open the blog or client testimonials links above; the gallery also links to short procedure demonstrations."]
  ],
  blog: [
    ["Are journal articles a substitute for professional assessment?", "No. Our guides provide general educational information and questions for your consultation. A qualified medical professional should assess individual concerns."],
    ["How can I follow up on a guide that interests me?", "Each article includes related clinic or treatment pages and relevant further reading. You can contact your preferred branch to arrange a consultation."]
  ]
} as const satisfies Record<string, PageQuestions>;

export const blogFaqs: Record<string,PageQuestions> = {
  "choose-best-aesthetic-clinic-multan": [
    ["What should I check beyond ratings when shortlisting Multan clinics?", "Ask who performs your proposed procedure, their relevant training and experience with similar skin types, how the clinic explains risks, and what follow-up is available."],
    ["Is there one best clinic for everyone?", "No single ranking establishes suitability for each person. Compare verified credentials, the consultation and the proposed treatment; choose care based on your individual needs."]
  ],
  "skin-care-clinic-or-dermatologist-multan": [
    ["Can I arrange a facial while I am unsure what is causing a skin change?", "Seek qualified medical assessment for unexplained or persistent changes before deciding on an elective facial or other cosmetic procedure."],
    ["How do I confirm whether I need a medical specialist?", "Ask about the qualifications and scope of the professional assessing you. A dermatologist can evaluate skin disease; cosmetic care alone does not establish a diagnosis."]
  ],
  "laser-hair-removal-consultation-multan": [
    ["Why mention previous hair removal methods during a laser consultation?", "Your practitioner needs to understand your hair, skin and recent treatments to plan preparation and assess suitability. Ask when to pause any hair removal methods."],
    ["What should I ask about laser treatment for different skin tones?", "Ask about the practitioner’s experience with your skin tone, the device and settings considered appropriate, and precautions against burns or pigmentation changes."]
  ],
  "multan-aesthetic-clinic-first-visit": [
    ["Should I expect a procedure on my first visit to a Multan clinic?", "A first visit may be a consultation only. Confirm the arrangement with the branch and take time to consider the recommendation before choosing care."],
    ["How can I prepare if I have a limited time for my visit?", "When arranging your appointment, tell the clinic how much time you have and ask how long assessment or the proposed procedure may take. Allow for travel and any aftercare discussion."]
  ]
};

export const treatmentPageFaqs: Record<TreatmentSlug,PageQuestions> = {
  laser: [
    ["Why are different areas assessed separately for laser hair removal?", "Hair colour, density and skin characteristics may vary between areas. Ask the practitioner to assess each relevant area and explain realistic outcomes and precautions."],
    ["What should I discuss about laser safety before proceeding?", "Ask about device suitability, eye protection, the practitioner’s experience and what to do if you have an unexpected reaction."]
  ],
  carbon: [
    ["Why is carbon laser consultation important for hands or lips?", "These areas have distinct skin characteristics and sensitivities. Ask whether treatment is appropriate for your selected area and what precautions are needed."],
    ["How can I compare a carbon laser option with a non-laser facial?", "Ask why a laser-based procedure is proposed for your concern, what alternatives may achieve your goal, and what risks and recovery each option involves."]
  ],
  hydrafacial: [
    ["Should I select the facial with the most steps?", "Not necessarily. Ask which steps and ingredients the selected service uses and whether a simpler protocol is appropriate for your skin."],
    ["How can I check that the facial protocol is compatible with my skin care?", "Tell the practitioner about your current products and recent procedures. Ask which steps should be adjusted and when to resume your usual skin care."]
  ],
  peels: [
    ["Why is peel depth part of the consultation?", "The formulation and depth can affect recovery and risks. Ask why a particular peel is proposed for your concern and skin tone."],
    ["What should I ask about care if a peel causes an unexpected reaction?", "Ask for individualized aftercare instructions and contact details before the procedure. Seek qualified medical advice if symptoms are severe or worsening."]
  ],
  prp: [
    ["How should I compare PRP for the face and scalp?", "These are distinct applications with different concerns. Ask about the evidence for the proposed use, alternatives, preparation and expected follow-up."],
    ["What should I ask about equipment used in a combined microneedling procedure?", "Ask which device and materials will be used, how infection control is managed, and whether the combination is appropriate for your concern."]
  ],
  fillers: [
    ["Are fillers, botulinum toxin and threads interchangeable?", "No. They are distinct procedures. A qualified clinician should explain the proposed product, purpose, relevant risks and alternative options."],
    ["What should I establish about the product before an injectable procedure?", "Ask for the product name, intended use, relevant local authorization, the practitioner's qualifications and the plan for managing complications."]
  ],
  drips: [
    ["Should I choose an IV drip based on a cosmetic goal alone?", "No. An IV treatment carries medical considerations. Ask a qualified clinician to explain the ingredients, evidence, medical suitability and risks before proceeding."],
    ["Can I compare drip options without knowing their ingredients?", "Ask the clinician to identify the exact formulation and explain why it is proposed, what alternatives exist and how safety will be assessed."]
  ],
  fat: [
    ["What should I discuss before deciding on body contouring?", "Clarify whether your concern is cosmetic contouring or weight management, and ask how the proposed procedure addresses that concern and what alternatives are available."],
    ["Why ask about the product used in fat-dissolving injections?", "Products have different evidence and safety profiles; unapproved injections can be harmful. Ask about the specific product and its authorization in Pakistan."]
  ],
  other: [
    ["Should a new or changing skin mark be cosmetically removed immediately?", "No. Arrange appropriate medical assessment of a new or changing skin mark before considering cosmetic removal."],
    ["How should I prepare for a consultation about a scar or raised skin area?", "Describe when it appeared and any changes or previous treatment. Ask about the cause, medical assessment and suitable options before deciding."]
  ]
};

export const treatmentSources: Partial<Record<TreatmentSlug,{href:string,label:string}>> = {
 laser:{href:"https://www.aad.org/public/cosmetic/hair-removal/laser-hair-removal-faqs",label:"AAD: laser hair removal questions"},
 peels:{href:"https://www.aad.org/public/cosmetic/younger-looking/chemical-peels-faqs",label:"AAD: chemical peels"},
 prp:{href:"https://www.fda.gov/medical-devices/aesthetic-cosmetic-devices/microneedling-devices",label:"FDA: microneedling devices"},
 fillers:{href:"https://www.fda.gov/medical-devices/aesthetic-cosmetic-devices/dermal-fillers-soft-tissue-fillers",label:"FDA: dermal fillers"},
 fat:{href:"https://www.fda.gov/drugs/buying-using-medicine-safely/using-fat-dissolving-injections-are-not-fda-approved-can-be-harmful",label:"FDA: risks of unapproved fat-dissolving injections"},
 other:{href:"https://www.aad.org/public/diseases/a-z/moles-treatment",label:"AAD: mole assessment and treatment"}
};

const branchQuestions:Record<string,PageQuestions> = {
 multan:[["Which landmarks help locate the main Multan clinic?","Head towards Chungi No. 6 on Bosan Road near Mashallah Electronics in North Gulgasht Colony; open the map on this page before starting your journey."],["Can I ask the Multan team about both skin and hair concerns?","Yes, request a consultation to discuss both concerns, and ask the team which qualified practitioner is available to assess them."]],
 karachi:[["Which part of DHA is the Karachi clinic in?","The clinic is at 100-C, 11th Commercial Street in DHA Phase II Extension, near Khayaban-e-Ittehad. Check the map on this page for the exact directions."],["Should I contact Karachi directly to confirm treatment availability?","Yes. Use the local number on this page and specify the procedure you want to discuss so the team can confirm the relevant appointment arrangement."]],
 bahawalpur:[["Which nearby landmark identifies the Bahawalpur clinic?","Find the clinic beside 14 Street Pizza near Dubai Chowk in Sadiq Colony. Open the location map for the route to the branch."],["How can I check an appointment before travelling to Bahawalpur?","Call the Bahawalpur local number displayed on this page and ask the clinic to confirm the preferred treatment, practitioner availability and visit time."]]
};

export function branchPageFaqs(branch:Branch):PageQuestions {return branchQuestions[branch.slug]??[];}
const cityFaqs: Record<string, PageQuestions> = {
 "laser/multan":[["Can I discuss laser options for multiple body areas at the Multan clinic?","Mention the areas during your Multan consultation so the practitioner can assess each and discuss the appointment duration and suitability."],["How can I confirm the Multan laser appointment before travelling along Bosan Road?","Use the local call link above to confirm your appointment and any preparation instructions before setting out."]],
 "laser/karachi":[["What should I tell the Karachi clinic if I recently waxed the intended laser treatment area?","Tell the practitioner about the timing and method of recent hair removal, and follow their individual instructions before your appointment."],["How can I plan the duration of a laser visit to DHA Phase II Extension?","Ask the Karachi team how long the consultation and proposed treatment area may take, then allow time for travel and aftercare."]],
 "laser/bahawalpur":[["Can I request a consultation before choosing laser sessions at Bahawalpur?","Yes. Ask the Bahawalpur team to arrange an assessment first, discuss the areas of concern and explain potential outcomes and session schedules."],["How should I prepare to visit the Bahawalpur branch for laser aftercare advice?","Contact the treating branch, explain that the enquiry relates to a previous laser procedure, and ask for individual aftercare advice. Seek urgent assessment for severe symptoms."]],
 "hydrafacial/multan":[["Can I ask the Multan clinic to explain each facial step?","Yes. Ask which cleansing, exfoliation, hydration and optional steps are included in the protocol you are considering."],["How can I discuss a facial if I recently used active skin care products?","Tell the Multan practitioner which products you used and when, so they can assess whether to adapt or postpone the service."]],
 "hydrafacial/karachi":[["What should I ask Karachi about a facial before an upcoming event?","Share your event date and ask whether the selected protocol allows sufficient time for recovery if you experience unexpected irritation."],["Can I confirm the facial option and visit duration with the Karachi branch?","Yes. Call the local clinic, specify which facial you are considering, and ask if there is enough time for consultation and the planned protocol."]],
 "hydrafacial/bahawalpur":[["How can I compare facial protocols at Bahawalpur if my skin reacts easily?","Explain your past reactions and allergies to the practitioner. Ask about products and optional steps and whether a gentler option or postponement is appropriate."],["What should I ask the Bahawalpur team about continuing skin care after a facial?","Ask for guidance on your existing products, which to avoid temporarily, and whom to contact if irritation persists."]]
};
export function cityTreatmentFaqs(slug:string,city:string):PageQuestions{return cityFaqs[slug+"/"+city]??[];}
