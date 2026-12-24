import PageFaq from "@/components/ui/PageFaq";
import { pageFaqs } from "@/data/page-faqs";
import { pageSeo } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import PageHero from "@/components/ui/PageHero";
import Locations from "@/components/home/Locations";
import ConsultCta from "@/components/home/ConsultCta";
import { site, treatmentSteps } from "@/data/site";
import styles from "./about.module.css";

export const metadata: Metadata = pageSeo("/about");

export default function AboutPage() {
  return <>
    <PageHero eyebrow="About Ella’s Aesthetics" title="Care that starts with listening" lead="Discover aesthetic and skin care across our three clinics in Multan, Karachi and Bahawalpur." image="/media/clinic-multan-reception.webp" imageAlt="Ella’s Aesthetics reception in Multan" imageCaption="Our Multan clinic">
      <div className={styles.actions}><Link href="/book" className="btn btn--light">Book consultation</Link><Link href="/services" className={styles.heroLink}>Explore treatments ↗</Link></div>
    </PageHero>
    <section className="section" aria-labelledby="our-story">
      <div className={`container ${styles.story}`}>
        <div className={styles.copy}>
          <p className="eyebrow">Who we are</p>
          <h2 id="our-story">Aesthetic care, close to home</h2>
          <p>Established in February 2025, Ella’s Aesthetics brings a range of skin, hair and aesthetic treatments together in three locations. Multan is our main branch, with clinics in Karachi and Bahawalpur. Our goal is to help you understand your options and make an informed decision about your care.</p>
          <p>From laser hair removal and Carbon Laser to HydraFacial, chemical peels and PRP, our treatment pages explain what each service involves. A consultation is the place to discuss your individual goals, suitability, risks and aftercare.</p>
          <dl className={styles.facts}><div><dt>3</dt><dd>Clinic locations</dd></div><div><dt>{site.established}</dt><dd>Established</dd></div><div><dt>{site.hours}</dt><dd>Multan daily clinic hours</dd></div></dl>
        </div>
        <figure className={styles.photo}><Image src="/media/clinic-karachi-reception.webp" alt="Ella’s Aesthetics reception in Karachi" width={640} height={800} /><figcaption>Our Karachi clinic</figcaption></figure>
      </div>
    </section>
    <section className="section section--soft" aria-labelledby="approach"><div className="container">
      <div className="section-head"><p className="eyebrow">Your visit</p><h2 id="approach">From consultation to aftercare</h2><p>We encourage you to ask questions before deciding on any treatment. Your clinician can determine whether a procedure is appropriate for you.</p></div>
      <ol className={styles.steps}>{treatmentSteps.map(step=><li key={step.title}><h3>{step.title}</h3><p>{step.body}</p></li>)}</ol>
      <div className={styles.actions}><Link href="/services" className="btn btn--primary">Explore all treatments</Link><Link href="/testimonials" className="btn btn--ghost">Read client feedback</Link><Link href="/doctors" className="btn btn--ghost">Meet your care team</Link></div>
    </div></section>
    <Locations />
    <ConsultCta />
  <PageFaq questions={pageFaqs.about} />
    </>;
}
