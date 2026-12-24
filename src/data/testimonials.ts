// Public Google Maps reviews checked on 22 December 2026: short, exact excerpts
// and individually paraphrased review summaries about service and environment only.
// No patient names, photos, prices or medical claims.
export const testimonials = [
  { branch: "multan", text: "The staff was very cooperative, friendly, and professional.", quote: true },
  { branch: "karachi", text: "The service was excellent, and the staff was highly professional.", quote: true },
  { branch: "bahawalpur", text: "The clinic itself was clean, well-maintained, and had a comfortable environment.", quote: true },
  { branch: "multan", text: "A welcoming team made the visit comfortable, with particular appreciation for the staff’s care.", quote: false },
  { branch: "karachi", text: "Very pleased with the overall visit and the care received.", quote: false },
  { branch: "bahawalpur", text: "Praised the beautiful, tidy surroundings, thoughtful service and attention to detail.", quote: false },
  { branch: "multan", text: "Enjoyed the welcoming clinic atmosphere and appreciated the courteous guidance from the team.", quote: false },
  { branch: "karachi", text: "Felt at ease throughout the visit and appreciated the team’s professionalism.", quote: false },
  { branch: "bahawalpur", text: "Described a smooth visit with supportive, considerate staff and excellent service.", quote: false },
  { branch: "multan", text: "Felt comfortable during the visit thanks to the friendly and respectful approach.", quote: false },
  { branch: "karachi", text: "Appreciated clear explanations, helpful aftercare guidance and a clean facility.", quote: false },
  { branch: "bahawalpur", text: "Valued the step-by-step explanations before starting and the repeated comfort checks.", quote: false },
  { branch: "multan", text: "A positive first visit, with gentle staff who were helpful throughout.", quote: false },
  { branch: "karachi", text: "Complimented the professional staff and hygienic clinic setting.", quote: false },
  { branch: "bahawalpur", text: "Noted a calm setting and a helpful, cooperative team.", quote: false },
  { branch: "multan", text: "Appreciated the careful attention, kindness and professionalism during the appointment.", quote: false },
  { branch: "karachi", text: "Enjoyed the service, found the staff welcoming and looked forward to returning.", quote: false },
  { branch: "bahawalpur", text: "Described the team as helpful and professional, with a positive first visit.", quote: false },
  { branch: "multan", text: "Thankful for considerate staff who made the appointment feel comfortable.", quote: false },
  { branch: "karachi", text: "Appreciated the attentive care, welcoming attitude and explanation of the process.", quote: false },
  { branch: "bahawalpur", text: "Felt comfortable, received clear explanations and was delighted with the care.", quote: false },
] as const;

// Public branch review summaries checked directly on the three Google Maps listings.
// Counts are review entries, not unique patients, and are not clinical outcome measures.
export const reviewSnapshotDate = "25 December 2026";
export const reviewSnapshot = {
  multan: { rating: "4.7", count: 781, fiveStarCount: 676 },
  karachi: { rating: "4.7", count: 535, fiveStarCount: 460 },
  bahawalpur: { rating: "4.7", count: 414, fiveStarCount: 345 },
} as const;
export const reviewTotals = Object.values(reviewSnapshot).reduce((total, branch) => ({
  reviews: total.reviews + branch.count,
  fiveStarReviews: total.fiveStarReviews + branch.fiveStarCount,
}), { reviews: 0, fiveStarReviews: 0 });
