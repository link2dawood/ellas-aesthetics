import { branchList } from "@/data/branches";
import styles from "./GoogleReviews.module.css";

export default function GoogleReviews() {
  return (
    <section className={styles.section} aria-labelledby="google-reviews-title">
      <div className={`container ${styles.layout}`}>
        <div>
          <p className="eyebrow">Google reviews</p>
          <h2 id="google-reviews-title">What clients say about Ella’s</h2>
          <p className={styles.intro}>
            Choose a clinic to read recent reviews directly on Google Maps.
          </p>
        </div>
        <ul className={styles.branches}>
          {branchList.map(branch => (
            <li key={branch.slug}>
              <a href={branch.map} target="_blank" rel="noopener noreferrer" aria-label={`Read ${branch.city} clinic reviews on Google Maps`}>
                <strong>{branch.city}</strong><span>Read Google reviews <span aria-hidden="true">↗</span></span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
