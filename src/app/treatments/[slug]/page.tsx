import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import PageHero from "@/components/ui/PageHero";
import PriceTable from "@/components/treatment/PriceTable";
import ProcessSteps from "@/components/treatment/ProcessSteps";
import Faq from "@/components/treatment/Faq";
import BookingForm from "@/components/booking/BookingForm";
import Icon from "@/components/ui/Icon";
import { getTreatment, treatmentSlugs, treatmentList } from "@/data/treatments";
import { site } from "@/data/site";
import styles from "./treatment.module.css";

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return treatmentSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const t = getTreatment(slug);
  if (!t) return { title: "Treatment not found" };
  return {
    title: `${t.name} — from ${t.from}`,
    description: t.lead,
  };
}

export default async function TreatmentPage({ params }: Props) {
  const { slug } = await params;
  const t = getTreatment(slug);
  if (!t) notFound();

  const others = treatmentList.filter((x) => x.slug !== t.slug).slice(0, 4);

  return (
    <>
      <PageHero
        eyebrow={t.category}
        title={t.name}
        lead={t.lead}
        image={t.image}
        imageAlt={`${t.name} treatment at ${site.name}`}
        position={t.position}
      >
        <div className={styles.heroMeta}>
          <span className={styles.from}>From {t.from}</span>
          <Link href="#book" className="btn btn--light">
            Book {t.name}
          </Link>
        </div>
      </PageHero>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2>{t.name} prices</h2>
            <p>
              Offer prices apply at Multan, Karachi and Bahawalpur. Your final
              plan is agreed at your consultation.
            </p>
          </div>
          <PriceTable items={t.items} caption={`${t.name} prices`} />
        </div>
      </section>

      <section className="section section--soft">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">How it works</p>
            <h2>What to expect</h2>
          </div>
          <ProcessSteps />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">FAQ</p>
            <h2>Common questions</h2>
          </div>
          <Faq />
        </div>
      </section>

      <section className="section section--soft" id="book">
        <div className="container">
          <p className="eyebrow">Appointment</p>
          <BookingForm
            defaultTreatment={
              t.items[0] ? `${t.items[0].name} (${t.items[0].offer})` : "Free consultation"
            }
            heading={`Book your ${t.name} appointment`}
          />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">Other treatments</p>
            <h2>You may also be looking for</h2>
          </div>
          <ul className={styles.others}>
            {others.map((o) => (
              <li key={o.slug}>
                <Link href={`/treatments/${o.slug}`} className={styles.otherCard}>
                  <span className={styles.otherIcon}>
                    <Icon name={o.icon} size={20} />
                  </span>
                  <strong>{o.name}</strong>
                  <small>From {o.from}</small>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
