import Image from "next/image";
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
            <h2>Explore our treatments</h2>
            <p>
              Laser, facials, peels, PRP, injectables, drips and more, available
              at Multan, Karachi and Bahawalpur.
            </p>
          </div>
          <Link href="/services" className="btn btn--ghost">
            All treatments
          </Link>
        </div>

        <ul className={styles.grid}>
          {treatmentList.map((t) => (
            <li key={t.slug}>
              <Link href={`/treatments/${t.slug}`} className={styles.card}>
                {t.approvedImage && <span className={styles.photo}>
                  <Image src={t.approvedImage.src} alt={t.approvedImage.alt} fill sizes="(max-width: 720px) 100vw, (max-width: 960px) 50vw, 33vw" style={{ objectPosition: t.approvedImage.position }} />
                </span>}
                {t.approvedImage?.illustrative && <small>Illustrative photo</small>}
                <span className={styles.count}>{t.items.length} treatment{t.items.length === 1 ? "" : "s"}</span>

                <h3>{t.name}</h3>
                <p>{t.lead}</p>

                <span className={styles.foot}>
                  <span className={styles.link}>
                    View details <Icon name="arrow" size={16} />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <aside className={styles.ageCare} aria-label="Care by age">
          <div><p className="eyebrow">Care by age · Multan</p><h3>Teen skin &amp; hair concerns</h3><p>Age-appropriate consultation guidance for breakouts, oily skin and hair concerns.</p></div>
          <Link className="btn btn--ghost" href="/teen-care">Explore Teen Care <Icon name="arrow" size={16} /></Link>
        </aside>
      </div>
    </section>
  );
}
