import Icon from "@/components/ui/Icon";
import { instagramReels, site } from "@/data/site";
import styles from "./InstagramReels.module.css";

export default function InstagramReels() {
  return (
    <section className="section section--soft">
      <div className="container">
        <div className={styles.head}>
          <div className="section-head">
            <p className="eyebrow">On Instagram</p>
            <h2>See it in action</h2>
            <p>
              Treatments and client visits at Ella&apos;s Aesthetics, straight
              from Instagram.
            </p>
          </div>
          <a
            href={site.instagramUrl}
            className="btn btn--ghost"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="instagram" size={16} /> Follow @{site.instagram}
          </a>
        </div>

        <ul className={styles.grid}>
          {instagramReels.map((r) => (
            <li key={r.handle}>
              <a
                href={r.url}
                className={styles.reel}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className={styles.thumb}>
                  <Icon name="play" size={28} />
                  <span className={styles.tag}>Reel</span>
                </span>
                <span className={styles.meta}>
                  <strong>{r.handle}</strong>
                  <small>{r.caption} · Watch on Instagram</small>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
