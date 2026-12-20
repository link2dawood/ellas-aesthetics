import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import PageHero from "@/components/ui/PageHero";
import PriceTable from "@/components/treatment/PriceTable";
import BookingForm from "@/components/booking/BookingForm";
import Icon from "@/components/ui/Icon";
import { treatmentList } from "@/data/treatments";
import styles from "./services.module.css";

export const metadata: Metadata = {
  title: "Services & prices",
  description:
    "Every treatment at Ella's Aesthetics with regular and offer prices: laser, carbon, HydraFacial, peels, PRP, injectables, drips and more.",
};

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Our services"
        title="Services & prices"
        lead="Laser, facials, peels, PRP, injectables, drips and more, available at Multan, Karachi and Bahawalpur. All offer prices apply at every branch."
      />

      <nav className={styles.jump} aria-label="Jump to a service">
        <div className={`container ${styles.jumpInner}`}>
          {treatmentList.map((t) => (
            <a key={t.slug} href={`#${t.slug}`} className={styles.jumpLink}>
              {t.name}
            </a>
          ))}
        </div>
      </nav>

      {treatmentList.map((t, i) => (
        <section
          key={t.slug}
          id={t.slug}
          className={`section ${i % 2 === 1 ? "section--soft" : ""}`}
        >
          <div className="container">
            <div className={styles.head}>
              <div className={styles.headCopy}>
                <p className="eyebrow">{t.category}</p>
                <h2>{t.name}</h2>
                <p className={styles.lead}>{t.lead}</p>
                <div className={styles.meta}>
                  <span className={styles.from}>From {t.from}</span>
                  <span className={styles.count}>
                    {t.items.length} treatment{t.items.length === 1 ? "" : "s"}
                  </span>
                </div>
                <Link href={`/treatments/${t.slug}`} className="btn btn--ghost">
                  {t.name} details <Icon name="arrow" size={16} />
                </Link>
              </div>

              <div className={styles.photo}>
                <Image
                  src={t.image}
                  alt={`${t.name} at Ella's Aesthetics`}
                  fill
                  sizes="(max-width: 960px) 100vw, 40vw"
                  className={styles.img}
                  style={{ objectPosition: t.position }}
                />
              </div>
            </div>

            <PriceTable items={t.items} caption={`${t.name} prices`} />
          </div>
        </section>
      ))}

      <section className="section section--soft" id="book">
        <div className="container">
          <p className="eyebrow">Appointment</p>
          <BookingForm />
        </div>
      </section>
    </>
  );
}
