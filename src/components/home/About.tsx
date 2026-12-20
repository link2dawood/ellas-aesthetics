import Link from "next/link";
import styles from "./About.module.css";

const stats = [
  { value: "3", label: "Branches" },
  { value: "1,600+", label: "Google reviews, rated 4.7–4.8 ★" },
  { value: "11–10", label: "Open 11 AM – 10 PM" },
];

export default function About() {
  return (
    <section className="section" id="about">
      <div className="container">
        <div className={styles.layout}>
          <div className="section-head">
            <p className="eyebrow">Welcome to Ella&apos;s Aesthetics</p>
            <h2>Advanced aesthetic and skin care, close to home</h2>
            <p>
              Ella&apos;s Aesthetics offers laser, PRP, facials and skin care at
              three clinics: Multan (our main branch), Karachi and Bahawalpur.
              Every new client starts with a consultation, so your treatment plan
              fits your skin and your goals.
            </p>
          </div>

          <div className={styles.side}>
            <dl className={styles.stats}>
              {stats.map((s) => (
                <div key={s.label} className={styles.stat}>
                  <dt>{s.value}</dt>
                  <dd>{s.label}</dd>
                </div>
              ))}
            </dl>
            <Link href="#locations" className="btn btn--ghost">
              More about us
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
