import { pageCanonical } from "@/lib/seo";
import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/ui/PageHero";
import TreatmentOptions from "@/components/treatment/TreatmentOptions";
import BookingForm from "@/components/booking/BookingForm";
import Icon from "@/components/ui/Icon";
import { treatmentList } from "@/data/treatments";
import styles from "./services.module.css";

export const metadata: Metadata = {
  ...pageCanonical("/services"),
  title: "Treatments",
  description:
    "Explore treatments at Ella's Aesthetics: laser, carbon, HydraFacial, peels, PRP, injectables, drips and more.",
};

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Our services"
        title="Treatments"
        lead="Laser, facials, peels, PRP, injectables, drips and more, available at Multan, Karachi and Bahawalpur."
      >
        <Link href="/faq" className="btn btn--light">Treatment FAQs</Link>
      </PageHero>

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
            <div className={styles.head} data-has-photo={Boolean(t.approvedImage)}>
              <div className={styles.headCopy}>
                <p className="eyebrow">{t.category}</p>
                <h2>{t.name}</h2>
                <p className={styles.lead}>{t.lead}</p>
                {t.approvedImage?.illustrative && <small>Illustrative photo</small>}
                <div className={styles.meta}>
                  <span className={styles.count}>
                    {t.items.length} treatment{t.items.length === 1 ? "" : "s"}
                  </span>
                </div>
                <Link href={`/treatments/${t.slug}`} className="btn btn--ghost">
                  {t.name} details <Icon name="arrow" size={16} />
                </Link>
              </div>

              {t.approvedImage && (
                <div className={styles.photo}>
                  <Image src={t.approvedImage.src} alt={t.approvedImage.alt} fill
                    sizes="(max-width: 960px) 92vw, 40vw" className={styles.img}
                    style={{ objectPosition: t.approvedImage.position }} />
                </div>
              )}
            </div>

            <TreatmentOptions items={t.items} />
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
