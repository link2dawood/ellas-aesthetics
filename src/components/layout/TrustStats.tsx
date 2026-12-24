import Link from "next/link";
import { branchList } from "@/data/branches";
import { site } from "@/data/site";
import { reviewSnapshot, reviewSnapshotDate, reviewTotals } from "@/data/testimonials";
import styles from "./TrustStats.module.css";

export default function TrustStats() {
  return <section data-site-chrome data-clinic-trust className={styles.section} aria-labelledby="clinic-trust-title">
    <div className="container">
      <div className={styles.heading}>
        <div><p className="eyebrow">Ella’s Aesthetics in numbers</p><h2 id="clinic-trust-title">Your confidence matters</h2></div>
        <Link href="/testimonials" className={styles.link}>Explore client feedback <span aria-hidden="true">↗</span></Link>
      </div>
      <dl className={styles.metrics}>
        <div><dt>Established</dt><dd>{site.established}</dd></div>
        <div><dt>Clinic locations</dt><dd>{branchList.length}</dd></div>
        <div><dt>Google reviews</dt><dd>{reviewTotals.reviews.toLocaleString("en-US")}</dd></div>
        <div><dt>Five-star Google reviews</dt><dd>{reviewTotals.fiveStarReviews.toLocaleString("en-US")}</dd></div>
      </dl>
      <ul className={styles.ratings} aria-label="Google Maps ratings by clinic">
        {branchList.map(branch => <li key={branch.slug}><a href={branch.map} target="_blank" rel="noopener noreferrer"><span className={styles.branch}>{branch.city} clinic</span><span className={styles.rating}><span aria-hidden="true">★</span> {reviewSnapshot[branch.slug].rating}/5 <span className={styles.count}>· {reviewSnapshot[branch.slug].count} reviews</span></span><span className={styles.open} aria-hidden="true">↗</span></a></li>)}
      </ul>
      <p className={styles.source}>Source: Google Maps, checked {reviewSnapshotDate}. Each listing’s rating and review count can change. Reviews are not a count of unique patients or evidence of treatment outcomes.</p>
    </div>
  </section>;
}
