import Link from "next/link";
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
              Find clinic updates on the official Ella&apos;s Aesthetics Instagram profiles.
            </p>
          </div>
          <a
            href={site.instagramUrl}
            className="btn btn--ghost"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="instagram" size={16} /> Follow us on Instagram
          </a>
        </div>

        <div className={styles.head}><Link href="/gallery" className="btn btn--primary">Watch our gallery</Link></div>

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
                  <span className={styles.tag}>Instagram</span>
                </span>
                <span className={styles.meta}>
                  <strong>{r.handle}</strong>
                  <small>{r.caption} · View on Instagram</small>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
