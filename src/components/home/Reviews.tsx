import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { branchList } from "@/data/branches";
import { reviewPlaceholders } from "@/data/site";
import styles from "./Reviews.module.css";

function Stars() {
  return (
    <span className={styles.stars} aria-label="5 out of 5 stars">
      {Array.from({ length: 5 }, (_, i) => (
        <Icon key={i} name="star" size={16} />
      ))}
    </span>
  );
}

export default function Reviews() {
  return (
    <section className="section" id="reviews">
      <div className="container">
        <div className="section-head">
          <p className="eyebrow">Client reviews</p>
          <h2>What our clients say</h2>
        </div>

        <ul className={styles.ratings}>
          {branchList.map((b) => (
            <li key={b.slug} className={styles.rating}>
              <span className={styles.city}>{b.city}</span>
              <span className={styles.score}>
                {b.ratingValue} <Icon name="star" size={16} />
              </span>
              <span className={styles.count}>
                {b.reviewCount} Google reviews
              </span>
            </li>
          ))}
        </ul>

        <ul className={styles.quotes}>
          {reviewPlaceholders.map((r, i) => (
            <li key={i} className={styles.quote}>
              <Stars />
              <blockquote>{r.quote}</blockquote>
              <cite>{r.author} · Google review</cite>
            </li>
          ))}
        </ul>

        <div className={styles.foot}>
          <Link href="#locations" className="btn btn--ghost">
            Reviews for each branch
          </Link>
        </div>
      </div>
    </section>
  );
}
