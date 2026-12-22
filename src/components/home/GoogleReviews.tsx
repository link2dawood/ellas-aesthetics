import { branchList } from "@/data/branches";
import styles from "./GoogleReviews.module.css";

// Public Google Maps observations, manually checked on 22 December 2026.
// Selected feedback is paraphrased; no patient name, medical outcome, or copied review text.
const reviewSnapshot = {
  multan: { rating: "4.7", count: 779, feedback: "Friendly staff, professional care and clear explanations during the visit." },
  karachi: { rating: "4.7", count: 533, feedback: "Attentive service and a gentle, professional approach from the clinic team." },
  bahawalpur: { rating: "4.7", count: 412, feedback: "A clean, comfortable clinic and welcoming, respectful staff." },
} as const;

export default function GoogleReviews() {
  return (
    <section className={styles.section} aria-labelledby="google-reviews-title">
      <div className="container">
        <div className={styles.heading}>
          <p className="eyebrow">Google reviews</p>
          <h2 id="google-reviews-title">What clients say about Ella’s</h2>
          <p className={styles.intro}>
            Explore selected feedback from Google Maps and read all reviews for your preferred clinic.
          </p>
        </div>
        <ul className={styles.branches}>
          {branchList.map(branch => {
            const review = reviewSnapshot[branch.slug];
            return (
              <li key={branch.slug} className={styles.card}>
                <div className={styles.cardTop}>
                  <strong>{branch.city}</strong>
                  <span className={styles.rating} aria-label={`${review.rating} out of 5 stars`}><span aria-hidden="true">★</span> {review.rating}/5</span>
                </div>
                <p className={styles.count}>{review.count} Google Maps reviews</p>
                <p className={styles.feedback}>{review.feedback}</p>
                <span className={styles.label}>Selected feedback · summary</span>
                <a href={branch.map} target="_blank" rel="noopener noreferrer" aria-label={`Read ${branch.city} clinic reviews on Google Maps`}>
                  Read all Google reviews <span aria-hidden="true">↗</span>
                </a>
              </li>
            );
          })}
        </ul>
        <p className={styles.source}>Source: Google Maps · Ratings and counts checked 22 December 2026; visit each listing for the latest reviews. Feedback summaries are not direct quotations.</p>
      </div>
    </section>
  );
}
