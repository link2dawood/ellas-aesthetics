import Link from "next/link";
import { site } from "@/data/site";
import styles from "./About.module.css";

const stats = [
  { value: "3", label: "Branches" },
  { value: site.established, label: "Established" },
  { value: "11–10", label: "Multan: 11 AM – 10 PM" },
];

export default function About() {
  return (
    <section className="section" id="about">
      <div className="container">
        <div className={styles.layout}>
          <div className="section-head">
            <p className="eyebrow">Welcome to Ella&apos;s Aesthetics</p>
            <h2>Advanced aesthetic and skin care in Multan</h2>
            <p>
              Ella&apos;s Aesthetics is an advanced aesthetic and skin care clinic in Pakistan, established in February 2025. We offer laser hair removal, HydraFacial, Carbon Laser, PRP and other
              skin care consultations across our clinic network in Multan (our main branch), Karachi and Bahawalpur.
              Confirm treatment availability with your chosen branch.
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
            <Link href="/about" className="btn btn--ghost">
              More about us
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
