import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { treatmentList } from "@/data/treatments";
import styles from "./ServicesGrid.module.css";

export default function ServicesGrid() {
  return (
    <section className="section section--soft" id="services">
      <div className="container">
        <div className={styles.head}>
          <div className="section-head">
            <p className="eyebrow">Our services</p>
            <h2>Every treatment, at offer prices</h2>
            <p>
              Laser, facials, peels, PRP, injectables, drips and more, available
              at Multan, Karachi and Bahawalpur.
            </p>
          </div>
          <Link href="/services" className="btn btn--ghost">
            All services &amp; prices
          </Link>
        </div>

        <ul className={styles.grid}>
          {treatmentList.map((t) => (
            <li key={t.slug}>
              <Link href={`/treatments/${t.slug}`} className={styles.card}>
                <span className={styles.top}>
                  <span className={styles.icon}>
                    <Icon name={t.icon} size={22} />
                  </span>
                  <span className={styles.count}>
                    {t.items.length} treatment{t.items.length === 1 ? "" : "s"}
                  </span>
                </span>

                <h3>{t.name}</h3>
                <p>{t.lead}</p>

                <span className={styles.foot}>
                  <span className={styles.from}>From {t.from}</span>
                  <span className={styles.link}>
                    See prices <Icon name="arrow" size={16} />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
