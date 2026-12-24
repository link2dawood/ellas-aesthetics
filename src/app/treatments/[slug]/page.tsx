import { branchList } from "@/data/branches";
import { isLocalTreatment } from "@/data/local-treatments";
import { breadcrumbStructuredData, pageSeo, treatmentStructuredData } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import PageHero from "@/components/ui/PageHero";
import TreatmentOptions from "@/components/treatment/TreatmentOptions";
import ProcessSteps from "@/components/treatment/ProcessSteps";
import PageFaq from "@/components/ui/PageFaq";
import { treatmentPageFaqs, treatmentSources } from "@/data/page-faqs";
import { treatmentGuides } from "@/data/treatment-guides";
import BookingForm from "@/components/booking/BookingForm";
import { getTreatment, treatmentSlugs, treatmentList } from "@/data/treatments";
import { site } from "@/data/site";
import styles from "./treatment.module.css";

interface Props {
  params: Promise<{ slug: string }>;
}

const procedureOverview = {
  laser: "Laser hair removal targets hair follicles in the selected area. The team will discuss your skin and hair type, the expected course of sessions, potential side effects and any precautions.",
  carbon: "A topical carbon layer is applied to the selected area before a clinician passes a laser over it. Options include face, hands, feet, neck, knuckles, lips and arms. Ask what is suitable for the area you want treated.",
  hydrafacial: "Compare the Signature and multi-step facials. A session may include cleansing, exfoliation and hydration; ask which steps and products are included in your chosen facial.",
  peels: "A chemical peel applies a solution to a selected area. The type and depth are chosen for your skin and goals; ask about sensitivity, downtime and aftercare before deciding.",
  prp: "PRP uses platelets prepared from a small sample of your own blood. The clinic lists separate face and scalp options, some combined with other procedures. Ask which treatment is appropriate and what evidence supports it.",
  fillers: "The brochure lists distinct options including fillers, lip tinting, PDO threads and botulinum toxin. These are different procedures; a clinician should explain the product, expected effects, alternatives and risks before you decide.",
  drips: "These are intravenous treatments, not routine skincare. Discuss ingredients, evidence, alternatives and risks with a qualified clinician before deciding whether a treatment is appropriate.",
  fat: "A consultation should distinguish body contouring from weight management and explain the proposed product, known risks, and alternatives. No result is guaranteed.",
  other: "A clinician should assess your concern before recommending a procedure. For a mole or new skin change, ask about medical evaluation before considering cosmetic removal.",
} as const;

const faqTopics = { laser: "laser-hair-removal", carbon: "facials-carbon", hydrafacial: "facials-carbon", peels: "chemical-peels", prp: "prp-microneedling-hair", fillers: "injectables-threads", drips: "wellness-other", fat: "wellness-other", other: "wellness-other" } as const;

export function generateStaticParams() {
  return treatmentSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const t = getTreatment(slug);
  if (!t) return { title: "Treatment not found" };
  return pageSeo(`/treatments/${slug}`);
}

export default async function TreatmentPage({ params }: Props) {
  const { slug } = await params;
  const t = getTreatment(slug);
  if (!t) notFound();

  const others = treatmentList.filter((x) => x.slug !== t.slug).slice(0, 4);
  const guide = treatmentGuides[t.slug];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbStructuredData({ label: "Treatments", path: "/services" }, { label: t.name, path: `/treatments/${t.slug}` })).replace(/</g, "\\u003c"),
        }}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(treatmentStructuredData(t)).replace(/</g, "\\u003c") }} />
      <PageHero
        eyebrow={t.category}
        title={t.name}
        lead={t.lead}
        image={t.approvedImage?.src}
        imageAlt={t.approvedImage?.alt}
        position={t.approvedImage?.position}
        imageCaption={t.approvedImage?.illustrative ? "Illustrative photo" : undefined}
      >
        <div className={styles.heroMeta}>
          <Link href="#book" className="btn btn--light">
            Book {t.name}
          </Link>
        </div>
      </PageHero>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2>What should I know about {t.name}?</h2>
            <p>{procedureOverview[t.slug]}</p>
            <p>
              Your clinician can help you choose an option and explain the procedure, risks and aftercare.
            </p>
          </div>
          <h2 style={{ marginBottom: "1rem" }}>Treatment options</h2>
          <TreatmentOptions items={t.items} />
          {isLocalTreatment(t.slug) && (
            <div className="section-head" style={{ marginTop: "2rem" }}>
              <h2>Plan a clinic visit</h2>
              <p>Check the local address, phone number and questions to ask before your visit.</p>
              <ul>
                {branchList.map((branch) => (
                  <li key={branch.slug}><Link href={`/treatments/${t.slug}/${branch.slug}`}>{t.name} in {branch.city}</Link></li>
                ))}
              </ul>
            </div>
          )}
          {t.slug === "carbon" && (
            <p className={styles.demo}>
              <Link href="/gallery#carbon-laser-hands" className="btn btn--ghost">
                View the Carbon Laser demonstration in the gallery
              </Link>
            </p>
          )}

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

      <section className="section" id="consultation-guide" aria-labelledby="consultation-guide-title">
        <div className="container">
          <div className="section-head"><p className="eyebrow">Patient education</p><h2 id="consultation-guide-title">{guide.title}</h2></div>
          <div className={styles.guideGrid}>{guide.sections.map(section => <div key={section.heading} className={styles.guideSection}><h3>{section.heading}</h3><p>{section.body}</p></div>)}</div>
          <div className={styles.guideFooter}><p>This is general educational information, not individual medical advice. Discuss suitability, risks and actual treatment availability with a qualified clinician. The references do not verify any particular product’s authorization in Pakistan.</p><p><strong>Further reading:</strong> {guide.sources.map((source, index) => <span key={source.href}>{index > 0 ? " · " : ""}<a href={source.href}>{source.label}</a></span>)}</p><p><Link href="/locations">Find a clinic near you</Link> · <Link href="#book">Request a consultation</Link></p></div>
        </div>
      </section>

      <section className="section section--soft" id="book">
        <div className="container">
          <p className="eyebrow">Appointment</p>
          <BookingForm
            defaultTreatment={
              t.items[0] ? `${t.items[0].name}` : "Consultation"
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
                  <strong>{o.name}</strong>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    <PageFaq questions={treatmentPageFaqs[t.slug]} topic={t.name} source={treatmentSources[t.slug]} />
      <section className="section"><div className="container"><Link className="btn btn--ghost" href={`/faq#${faqTopics[t.slug]}`}>Read more questions about {t.name}</Link></div></section>
    </>
  );
}
