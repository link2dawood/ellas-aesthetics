import PageFaq from "@/components/ui/PageFaq";
import { cityTreatmentFaqs } from "@/data/page-faqs";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHero from "@/components/ui/PageHero";
import { site } from "@/data/site";
import { getLocalTreatment, localTreatmentRoutes } from "@/data/local-treatments";
import { breadcrumbStructuredData, pageSeo } from "@/lib/seo";
import styles from "@/app/site-map/directory.module.css";

type Props = { params: Promise<{ slug: string; city: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return localTreatmentRoutes.map(({ slug, city }) => ({ slug, city }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, city } = await params;
  const entry = getLocalTreatment(slug, city);
  if (!entry) notFound();
  return pageSeo(`/treatments/${slug}/${city}`);
}

export default async function CityTreatment({ params }: Props) {
  const { slug, city } = await params;
  const entry = getLocalTreatment(slug, city);
  if (!entry) notFound();
  const { branch, content, arrival } = entry;
  const title = `${content.name} in ${branch.city}`;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(breadcrumbStructuredData(
          { label: content.name, path: `/treatments/${slug}` },
          { label: title, path: `/treatments/${slug}/${city}` },
        )).replace(/</g, "\\u003c"),
      }} />
      <PageHero eyebrow={`${branch.city} clinic`} title={title} lead={`Plan your visit to ${site.name}. Call the ${branch.city} clinic to confirm the treatment option and appointment availability before travelling.`}>
        <a className="btn btn--primary" href={branch.tel}>Call {branch.city}: {branch.phone}</a>
        <a className="btn btn--ghost" href={branch.dir} target="_blank" rel="noopener noreferrer">Get directions</a>
      </PageHero>
      <section className="section">
        <div className={`container ${styles.layout}`}>
          <div className={styles.group}>
            <h2>What to discuss at your consultation</h2>
            <p>{content.visit}</p>
            <h2>Before your visit</h2>
            <p>{content.preparation}</p>
            <h2>Aftercare questions</h2>
            <p>{content.aftercare}</p>
            {content.source && <p><a href={content.source}>{content.sourceLabel}</a></p>}
            <p><Link href={`/treatments/${slug}`}>Explore all {content.name} options</Link></p>
          </div>
          <aside className={styles.group}>
            <h2>Getting to the {branch.city} clinic</h2>
            <p>{arrival}</p>
            <p>{branch.addr}</p>
            <p>{branch.slug === "multan" ? `Clinic hours: ${site.hours} daily. Call ahead to confirm availability.` : "Call the clinic to confirm opening hours and appointment availability."}</p>
            <p><Link href={`/branches/${city}`}>More about the {branch.city} clinic</Link></p>
          </aside>
        </div>
      </section>
    <PageFaq questions={cityTreatmentFaqs(slug,city)} topic={title} source={content.source?{href:content.source,label:content.sourceLabel}:undefined} />
    </>
  );
}
