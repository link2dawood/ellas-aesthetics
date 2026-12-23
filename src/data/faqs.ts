export type FAQLink = { label: string; href: string };
export type FAQSection = {
  id: string; title: string; intro: string;
  items: readonly (readonly [question: string, answer: string])[];
  links?: readonly FAQLink[]; sources?: readonly FAQLink[];
};

export const faqSections: readonly FAQSection[] = [
  {
    id: 'clinic-locations', title: 'Clinic locations & contact', intro: 'Find your nearest Ella’s Aesthetics clinic and plan your visit.',
    items: [
      ['What is Ella’s Aesthetics?', 'Ella’s Aesthetics is an aesthetic and skin care clinic with locations in Multan, Karachi and Bahawalpur. The treatment directory includes laser hair removal, facials, carbon laser, chemical peels, PRP, injectables and other consultations.'],
      ['Where is Ella’s Aesthetics in Multan?', 'Our main branch is at Chungi No. 6, Bosan Road, near Mashallah Electronics, North Gulgasht Colony, Multan 60000. Use the Multan branch page for a map and directions.'],
      ['Where is Ella’s Aesthetics in Karachi?', 'The Karachi clinic is at 100-C, 11th Commercial Street, Khayaban-e-Ittehad, DHA Phase II Extension, Karachi 75500. Its location page includes directions and a contact number.'],
      ['Where is Ella’s Aesthetics in Bahawalpur?', 'The Bahawalpur clinic is at Dubai Chowk, beside 14 Street Pizza, Sadiq Colony, Bahawalpur 63100. Open the Bahawalpur page for directions.'],
      ['What is the main clinic phone number?', 'Call 0300 0557102 for Multan. Karachi’s local number is 0300 0557101 and Bahawalpur’s is 0300 0557103. The locations page has tap-to-call links.'],
      ['What is the Ella’s Aesthetics WhatsApp number?', 'Use 0300 0557102. Select the branch you want when using our website so your message includes the correct city.'],
      ['What are the clinic opening hours?', 'The Multan clinic lists 11:00 AM to 10:00 PM daily. Check with your chosen branch before travelling, particularly during public holidays or special events.'],
      ['How do I find directions to my clinic?', 'Choose your branch from Locations and select Get Directions to open the address in Google Maps. Confirm the city before starting your journey.'],
      ['Does every branch provide the same treatments?', 'Our website shows the overall treatment range; availability of individual procedures, devices and staff can differ. Contact the branch you want and ask it to confirm the service.'],
      ['Where can I read genuine customer reviews?', 'The client feedback section on our homepage links to the original Google Maps reviews for all three clinics. You can browse the individual branch profiles for the latest feedback.'],
    ], links: [{label:'Multan clinic',href:'/branches/multan'},{label:'Karachi clinic',href:'/branches/karachi'},{label:'Bahawalpur clinic',href:'/branches/bahawalpur'},{label:'Client reviews',href:'/#google-reviews-title'}],
  },
  {
    id:'booking-consultation',title:'Appointments & consultations',intro:'How requests work and what to expect before visiting.',
    items:[
      ['How do I book an appointment at Ella’s Aesthetics?', 'Open Book Appointment, choose your branch, treatment, preferred date and time, and follow the form instructions. You can also call or message your chosen clinic directly.'],
      ['Is my appointment confirmed when I choose a time?', 'No. Your selected time is a request. Wait for the clinic to confirm availability before travelling. A message or request receipt does not by itself reserve an appointment.'],
      ['Can I book a consultation without choosing a treatment?', 'Yes. Select Consultation if you are unsure which service is appropriate. Bring your questions and discuss your goals before deciding on a procedure.'],
      ['Can I book a same-day appointment?', 'Contact your chosen branch to ask about availability for the day. Do not assume a preferred slot is open until the clinic confirms it.'],
      ['Can I walk in without an appointment?', 'Call the clinic before visiting without a confirmed appointment. The team can tell you whether a practitioner and the treatment you need are available.'],
      ['How can I reschedule my appointment?', 'Contact the branch that confirmed your appointment, ideally in the same conversation. Provide your booking reference if you have one and ask for a new date to be confirmed.'],
      ['How can I cancel my appointment?', 'Let the clinic know as soon as possible if you cannot attend. Provide your appointment reference or confirmed date and time, and request confirmation that it has been cancelled.'],
      ['How long should I allow for a visit?', 'Visit length depends on consultation, the treatment area and the procedure. Ask the team for a time estimate when confirming your visit, especially if you have travel plans.'],
      ['Can I ask for a particular practitioner?', 'You can ask the clinic who is available and who would perform the procedure. Ask about their relevant qualifications and experience before making a decision.'],
      ['Can I book a follow-up appointment at a different branch?', 'Ask both clinics whether continuity of care can be arranged. The new branch should know which treatment you received and any instructions your original practitioner provided.'],
    ],links:[{label:'Book an appointment',href:'/book'},{label:'Contact the clinic',href:'/contact'}],
  },
  {
    id:'before-treatment',title:'Before your treatment',intro:'Prepare for an informed, individual consultation.',items:[
      ['What should I bring to my first consultation?', 'Bring a list of your medicines, supplements, allergies and relevant medical conditions. Note your previous skin or hair treatments and the questions you want answered.'],
      ['How do I choose the right aesthetic treatment?', 'Start with the concern you want to address, not a particular device. A consultation should consider your skin, medical history, goals, alternatives and the risks of each option.'],
      ['Can I have a treatment if I am pregnant or breastfeeding?', 'Tell the practitioner before booking. Suitability depends on the specific procedure and products involved; some elective treatments may need to be postponed. Ask for individualized clinical advice.'],
      ['Can I have a treatment while taking medication?', 'Tell the practitioner about prescription and non-prescription medicines, including skin products and supplements. Do not stop prescribed medication on your own to prepare for a cosmetic procedure.'],
      ['What if I have sensitive skin or allergies?', 'Explain your previous reactions and any known allergies, including reactions to skincare products. Ask which products or devices will be used and whether a suitability test is needed.'],
      ['Can I have treatment if I have an active rash, wound or infection?', 'Tell the clinic before your visit. A practitioner may need to examine or treat the underlying problem first and postpone an elective procedure. Do not attempt to cover or conceal affected skin.'],
      ['Do I need to remove makeup before a treatment?', 'Ask your chosen clinic how to arrive for your specific procedure. For facial treatments, the team may need to examine your skin without cosmetics.'],
      ['Can I combine two aesthetic treatments on the same day?', 'Combination treatments require individual assessment. Ask whether the procedures are compatible and what interval is appropriate rather than assuming they can be performed together.'],
      ['Can I have an aesthetic treatment before a wedding or event?', 'Tell the clinician your event date early. Recovery, redness and results vary, so allow time for the recommended treatment schedule and any unexpected downtime.'],
      ['What should I ask about products and equipment?', 'Ask for the device or product name, the intended use, who will perform the treatment, infection-control arrangements and relevant local authorization. Ask about risks, alternatives and how to get help afterward.'],
    ],links:[{label:'Compare our treatments',href:'/services'},{label:'Request a consultation',href:'/book'}],
  },
  {
    id:'laser-hair-removal',title:'Laser hair removal',intro:'Questions about facial, full-body and targeted laser hair reduction.',items:[
      ['What is laser hair removal?', 'Laser hair removal uses light energy to target hair follicles and reduce unwanted hair growth. A consultation helps determine whether your hair, skin and treatment area are appropriate.'],
      ['Is laser hair removal permanent?', 'Laser treatment is generally described as long-term hair reduction, not a guarantee that every hair will disappear forever. Regrowth and maintenance requirements vary.'],
      ['How many laser hair removal sessions will I need?', 'There is no single number for everyone. Hair characteristics, the body area and response to previous sessions affect the plan. Ask the practitioner for realistic expectations and how progress will be reviewed.'],
      ['Does laser hair removal hurt?', 'Sensation differs by treatment area, device and individual sensitivity. Ask how comfort will be managed and how to alert the practitioner if you feel excessive pain.'],
      ['Can laser hair removal be suitable for darker skin?', 'It may be an option, but device selection and practitioner experience with your skin tone matter. Incorrect treatment can injure skin or alter pigmentation. Ask for an assessment before proceeding.'],
      ['Does Ella’s offer full-body laser hair removal?', 'Full Body Laser is listed in the laser services directory. Ask your selected branch which areas it includes and whether an individual treatment plan is suitable.'],
      ['Can I book face laser or beard-line laser?', 'Full Face Laser and Beard Line Laser are listed services. Ask which parts can be treated, how sensitive areas are protected and whether your hair type is appropriate.'],
      ['Can I have laser treatment for only one area?', 'The clinic lists Per Part Laser for individual areas. Tell the branch which body area you want assessed so it can confirm whether that service is available.'],
      ['Should I shave or wax before a laser appointment?', 'Follow the clinic’s preparation instructions. Ask specifically about shaving, waxing, plucking and recent sun exposure, because preparation differs with the treatment area and device.'],
      ['Where can I find laser hair removal in Multan, Karachi or Bahawalpur?', 'We have dedicated local laser hair removal guides for all three cities. Each links to the branch, consultation options and location details. Contact the clinic to confirm device and service availability.'],
    ],links:[{label:'Laser hair removal treatments',href:'/treatments/laser'},{label:'Laser hair removal in Multan',href:'/treatments/laser/multan'},{label:'Laser hair removal in Karachi',href:'/treatments/laser/karachi'},{label:'Laser hair removal in Bahawalpur',href:'/treatments/laser/bahawalpur'}],sources:[{label:'American Academy of Dermatology: laser hair removal',href:'https://www.aad.org/public/cosmetic/hair-removal/laser-hair-removal-faqs'}],
  },
  {
    id:'facials-carbon',title:'HydraFacial & carbon laser',intro:'Understand the clinic’s facial and carbon treatment options.',items:[
      ['What is a HydraFacial?', 'HydraFacial is a facial treatment category focused on cleansing, exfoliation and hydration. The exact steps and products depend on the selected service; ask the branch what is included.'],
      ['Which HydraFacial options does Ella’s list?', 'The treatment directory lists Signature, 17 Step, 14 Step, 12 Step and 6 Step facials, as well as High Frequency Facial. Ask the clinic to confirm the steps for the option you choose.'],
      ['What is the difference between a 6-step and a 12-step facial?', 'The step count refers to the selected facial protocol, not a guarantee of better results. Ask which products, device steps and optional additions are included, and whether a simpler facial is preferable for your skin.'],
      ['Can a HydraFacial help with dull or congested-looking skin?', 'If your concern is dullness, oiliness or congestion, discuss it during a consultation. A facial may be considered for cosmetic skin care, but persistent acne or other skin disease needs appropriate assessment.'],
      ['Can I have a facial if my skin is very sensitive?', 'Tell the clinic if your skin reacts easily, if you have eczema or rosacea, or if you recently had another treatment. The practitioner can assess whether a facial, a modified approach or postponement is appropriate.'],
      ['Is HydraFacial available in Multan, Karachi and Bahawalpur?', 'Our location-specific HydraFacial guides cover all three clinics and link to their contact and booking options. Check with your chosen branch for the exact facial protocol and availability.'],
      ['What is a carbon laser facial?', 'A carbon laser facial is a cosmetic laser procedure involving a carbon-based topical preparation. Ask what equipment and products will be used, why the procedure is proposed and whether it is appropriate for your skin.'],
      ['What carbon laser treatment areas are listed?', 'Ella’s lists Face, Hand, Feet, Neck, Knuckles, Lip and Arm Carbon. The list is not a personal suitability recommendation; ask the clinician to assess sensitive areas and confirm the available procedure.'],
      ['What is the difference between HydraFacial and carbon laser?', 'The HydraFacial category focuses on facial cleansing and hydration, while carbon laser is a laser-based procedure. Suitability and the risks are different, so compare them during consultation rather than assuming they are interchangeable.'],
      ['Can I see facial and carbon laser demonstrations before visiting?', 'Our Gallery and Reels pages contain selected treatment footage and images. They are useful for understanding the setting, but do not establish your personal outcome or how the same procedure will be performed for you.'],
    ],links:[{label:'HydraFacial guide',href:'/treatments/hydrafacial'},{label:'Carbon laser guide',href:'/treatments/carbon'},{label:'HydraFacial in Multan',href:'/treatments/hydrafacial/multan'},{label:'HydraFacial in Karachi',href:'/treatments/hydrafacial/karachi'},{label:'HydraFacial in Bahawalpur',href:'/treatments/hydrafacial/bahawalpur'},{label:'Watch treatment reels',href:'/reels'}],
  },
  {
    id:'chemical-peels',title:'Chemical peels & skin concerns',intro:'Questions to discuss with your skin care practitioner.',items:[
      ['What is a chemical peel?', 'A chemical peel is a professional procedure in which a chemical solution is applied to the skin to produce a controlled exfoliating effect. The depth and formulation determine the intended use, recovery and potential side effects.'],
      ['Which chemical peels are listed at Ella’s?', 'The services directory lists peels for pigmentation and acne, Melanopeel, Glutathione Peel, Brightening Peel, Comedopeel and Biore Peel. Ask your branch to confirm the individual formulation and availability.'],
      ['Can a chemical peel treat acne?', 'Some peels may be considered for selected acne-related concerns. The type and severity of acne matter; seek a skin assessment rather than treating inflamed or persistent acne with a cosmetic procedure alone.'],
      ['Can a chemical peel help pigmentation or uneven skin tone?', 'A peel may be considered for particular pigmentation concerns, but the cause of the discoloration matters. A clinician should assess the diagnosis, alternatives and risk of further pigment changes first.'],
      ['Are chemical peels suitable for darker skin tones?', 'Some can be appropriate, but skin of color may be more vulnerable to pigment changes after an unsuitable peel. Ask about the practitioner’s experience with your skin tone and the selected peel.'],
      ['Will my skin visibly peel afterward?', 'The amount of flaking and redness depends on the depth and formulation. Some peels produce little visible peeling; others require a longer recovery. Ask about expected changes before consenting.'],
      ['When can I return to work after a chemical peel?', 'Recovery depends on peel depth and how your skin responds. Discuss your planned activities, potential downtime and aftercare before choosing the treatment.'],
      ['Can I restart retinol or exfoliating products after a peel?', 'Ask your practitioner when each product can safely be resumed. Skin can be more sensitive while healing, so do not restart active ingredients based on someone else’s routine.'],
    ],links:[{label:'Chemical peels',href:'/treatments/peels'}],sources:[{label:'American Academy of Dermatology: chemical peel questions',href:'https://www.aad.org/public/cosmetic/younger-looking/chemical-peels-faqs'}],
  },
  {
    id:'prp-microneedling-hair',title:'PRP, microneedling & hair care',intro:'Explore the hair and skin regeneration consultation options.',items:[
      ['What does PRP stand for?', 'PRP means platelet-rich plasma, a preparation derived from a person’s own blood. Ask a qualified clinician about the intended use, preparation method, evidence and possible complications for your concern.'],
      ['What is microneedling?', 'Microneedling uses a device with small needles to create controlled punctures in the skin. It is not the same as simple facial cleansing and carries risks, including skin injury or infection.'],
      ['What is Face PRP with microneedling?', 'This is a combined service listed by Ella’s. Ask the practitioner whether the combination is appropriate and supported for your goals, what devices and materials are proposed, and the alternatives.'],
      ['Does Ella’s offer PRP for hair or scalp concerns?', 'Hair or Scalp PRP is listed among our consultation options. The cause of hair thinning or shedding should be assessed before choosing any procedure.'],
      ['What is hair mesotherapy?', 'Mesotherapy refers to injecting substances into or near the skin or scalp. The products, technique, evidence and risks can differ. Ask exactly what would be used and why it is appropriate.'],
      ['What is the difference between PRP and hair mesotherapy?', 'PRP involves a preparation from your own blood; mesotherapy may involve other injected substances. These are not interchangeable. Ask about the diagnosis and evidence for the particular approach.'],
      ['What are PRGF, PDRN and exosome treatments?', 'These are distinct terms listed in our treatment directory. They involve different materials and proposed uses; product quality, evidence and authorization can vary. Ask the clinic for the exact product and discuss established alternatives.'],
      ['Can PRP or mesotherapy guarantee hair regrowth?', 'No treatment can guarantee hair regrowth. Response depends on the underlying cause, individual factors and the evidence for the intervention. A clinician should first assess the pattern of hair loss.'],
      ['What should I ask before microneedling?', 'Ask which device will be used, its intended use, sterile single-use components, the experience of the clinician, pigment-change risks and the recovery plan. Ask separately if it includes radiofrequency.'],
      ['Can I use a cosmetic procedure for sudden or patchy hair loss?', 'Sudden or patchy hair loss can have medical causes. Arrange an appropriate medical evaluation rather than relying on a cosmetic-treatment booking to diagnose it.'],
    ],links:[{label:'PRP and regeneration',href:'/treatments/prp'}],sources:[{label:'U.S. FDA: microneedling device risks and considerations',href:'https://www.fda.gov/medical-devices/aesthetic-cosmetic-devices/microneedling-devices'},{label:'U.S. FDA: radiofrequency microneedling safety',href:'https://www.fda.gov/medical-devices/safety-communications/potential-risks-certain-uses-radiofrequency-rf-microneedling-fda-safety-communication'}],
  },
  {
    id:'injectables-threads',title:'Fillers, Botox & threads',intro:'Questions about consultation, products, medical suitability and risks.',items:[
      ['What are dermal fillers?', 'Dermal fillers are injectable materials used for certain cosmetic volume or contour concerns. Each product has specific intended uses and risks. Ask a qualified clinician about alternatives and the product proposed.'],
      ['What is Botox treatment?', 'Botox is a brand of botulinum toxin used for specific medical and cosmetic purposes. Cosmetic suitability and approved indications depend on the product and assessment; ask the clinician what is appropriate for you.'],
      ['How are fillers different from Botox?', 'Fillers introduce material to alter volume or contour; botulinum toxin affects targeted muscle activity. They have different uses and risk profiles and are not substitutes for one another.'],
      ['Does Ella’s offer lip filler consultations?', 'Lip Fillers are listed in the treatment directory. Ask the branch to confirm availability, who performs the procedure, which product is proposed, and the possible risks and alternatives.'],
      ['What is Baby Botox?', 'Baby Botox is an informal cosmetic term, not a standardized treatment plan. Ask what the practitioner means, which areas and product would be involved, and what is realistic for your concerns.'],
      ['What are PDO threads?', 'PDO threads are absorbable threads used in certain cosmetic procedures. A consultation should address suitability, the intended effect, infection and other risks, recovery, and non-procedural alternatives.'],
      ['Can Botox or fillers look natural?', 'Discuss the appearance you want and what would be realistic. A consultation should consider leaving areas untreated or choosing no intervention; cosmetic outcomes cannot be promised.'],
      ['How long do fillers or Botox last?', 'Duration varies with the product, treatment area and individual response. Ask about the specific product, expected timeline, follow-up and what happens if you decide not to repeat treatment.'],
      ['What risks should I ask about before filler treatment?', 'Ask about the possibility of swelling, infection, lumps or unintended injection into a blood vessel. Vascular complications can be serious, so ask how the practitioner identifies and manages them.'],
      ['What if I develop severe pain or eyesight changes after filler?', 'Severe pain, sudden visual changes or unusual skin discoloration following filler can signal a serious complication. Seek urgent medical care immediately and inform the treating clinician; do not wait for a routine appointment.'],
    ],links:[{label:'Fillers, Botox and threads',href:'/treatments/fillers'}],sources:[{label:'U.S. FDA: dermal fillers and risks',href:'https://www.fda.gov/medical-devices/aesthetic-cosmetic-devices/dermal-fillers-soft-tissue-fillers'},{label:'U.S. FDA: botulinum toxin product safety',href:'https://www.fda.gov/news-events/press-announcements/fda-warns-companies-over-illegal-marketing-botox-and-related-products'}],
  },
  {
    id:'wellness-other',title:'Drips, body contouring & other concerns',intro:'Understand these consultation categories and when medical assessment matters.',items:[
      ['What IV drip options are listed at Ella’s?', 'The directory lists Vitamin C, Whitening, Energy Booster and Bio Rae drips. This is a service catalogue, not a recommendation or claim of benefits. Ask a qualified clinician about individual ingredients, necessity and safety.'],
      ['Are IV drips appropriate for everyone?', 'No. IV administration is a medical intervention and suitability depends on the ingredients, medical history and individual assessment. Discuss risks and alternatives with a qualified clinician.'],
      ['Can IV drips guarantee skin lightening or increased energy?', 'No such result can be guaranteed. Ask what evidence supports the specific ingredients and indication. A medical evaluation may be more appropriate for persistent fatigue or skin changes.'],
      ['What is fat dissolving or body contouring?', 'Body-contouring consultations explore options for localized cosmetic concerns. Injectable fat-dissolving products have important risks; ask about the exact product, authorization, evidence and alternatives before considering one.'],
      ['Can body-contouring procedures replace weight management?', 'Cosmetic body contouring is not a substitute for medical care or an individualized approach to weight management. Discuss your goals and whether a procedure is necessary or appropriate.'],
      ['Does Ella’s offer mole removal consultations?', 'Mole Removal is listed in the Other Treatments section. A clinician should examine the mole first and decide whether further medical evaluation is required before any removal.'],
      ['Should a new or changing mole be removed for cosmetic reasons?', 'A new or changing mole, or one that bleeds, should receive appropriate medical evaluation before any cosmetic removal. Do not try to remove it yourself or use a home removal product.'],
      ['Can I ask about keloid scars or under-eye concerns?', 'Keloid Treatment and AMI Eyes are listed among Other Treatments. Ask a clinician to assess the concern, explain the proposed approach and discuss limitations before proceeding.'],
    ],links:[{label:'IV consultations',href:'/treatments/drips'},{label:'Body-contouring consultations',href:'/treatments/fat'},{label:'Other treatment consultations',href:'/treatments/other'}],sources:[{label:'U.S. FDA: risks of unapproved fat-dissolving injections',href:'https://www.fda.gov/drugs/buying-using-medicine-safely/using-fat-dissolving-injections-are-not-fda-approved-can-be-harmful'},{label:'American Academy of Dermatology: mole evaluation and treatment',href:'https://www.aad.org/public/diseases/a-z/moles-treatment'}],
  },
  {
    id:'aftercare-privacy',title:'Aftercare, follow-up & privacy',intro:'Know where to get help and how to manage your details.',items:[
      ['When should I follow up after a treatment?', 'Ask the treating clinician for a follow-up schedule before leaving. It depends on the procedure and your response; earlier review may be needed if a problem develops.'],
      ['Can I wear makeup after an aesthetic procedure?', 'Follow the individual aftercare instructions. The appropriate timing depends on the treatment and whether your skin has healed; ask before applying cosmetics.'],
      ['When can I exercise, swim or use a sauna after treatment?', 'There is no single interval for every procedure. Ask your practitioner when it is appropriate to resume these activities and clarify any restrictions before leaving the clinic.'],
      ['How important is sun protection after skin treatments?', 'Some procedures can make skin more sensitive while it heals. Ask about sun avoidance and appropriate protection for your specific treatment, rather than following one generic recovery schedule.'],
      ['What if I feel unwell or notice a reaction after treatment?', 'Contact the treating clinician promptly for concerning symptoms. For severe pain, difficulty breathing, sudden vision changes or other emergency symptoms, seek urgent medical attention immediately.'],
      ['Can I use the website reels to judge my likely results?', 'No. The gallery shows selected treatment-related content and labeled illustrative images. They are not a personalized prediction, diagnosis or promise of the same result.'],
      ['What information should I include in an appointment request?', 'Provide basic contact details, the clinic and preferred time, and the service you want to discuss. Avoid including detailed private medical information in general enquiry fields; discuss it with the clinician through an appropriate channel.'],
      ['Where can I read the clinic website’s privacy policy?', 'Our Privacy Policy describes how the website handles appointment and contact information. Review it before using the booking form or sharing personal information.'],
      ['Where can I find the website terms and conditions?', 'The Terms and Conditions page explains the website’s use and appointment-request process. It is available from the footer and linked below.'],
      ['How can I contact the clinic with a concern or feedback?', 'Use the Contact page or call your selected branch, and explain the issue so the team can respond. For a problem related to your treatment, ask to speak with the treating practitioner.'],
    ],links:[{label:'Privacy policy',href:'/privacy-policy'},{label:'Terms and conditions',href:'/terms-and-conditions'},{label:'Contact us',href:'/contact'},{label:'Gallery',href:'/gallery'}],
  },
];

export const faqCount = faqSections.reduce((sum, section) => sum + section.items.length, 0);

/** Match all query words, including the common spaced spelling “hydra facial”. */
export function faqSearchTerms(value: string): string[] {
  return value.toLowerCase().replace(/hydra\s+facial/g, 'hydrafacial').replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean);
}

export function faqMatches(query: string, question: string, answer: string, category: string): boolean {
  const content = faqSearchTerms(`${category} ${question} ${answer}`).join(' ');
  return faqSearchTerms(query).every(term => content.includes(term));
}
