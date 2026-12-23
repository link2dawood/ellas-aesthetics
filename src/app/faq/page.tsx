import type { Metadata } from "next";
import Link from "next/link";
import { faqCount } from "@/data/faqs";
import { pageCanonical, siteOrigin } from "@/lib/seo";
import FaqDirectory from "./FaqDirectory";
import styles from "./faq.module.css";

export const metadata: Metadata = {
  ...pageCanonical("/faq"),
  title: "Clinic & Treatment FAQs | Laser, HydraFacial, PRP & Booking",
  description: "Answers to common questions about Ella’s Aesthetics in Multan, Karachi and Bahawalpur: booking, laser hair removal, HydraFacial, PRP, skin care and aftercare.",
};

export default function FAQ() {
  const breadcrumb = {"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[{"@type":"ListItem",position:1,name:"Home",item:siteOrigin+"/"},{"@type":"ListItem",position:2,name:"FAQs",item:siteOrigin+"/faq"}]};
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(breadcrumb)}} />
    <section className={styles.hero}>
      <div className="container">
        <nav aria-label="Breadcrumb" className={styles.breadcrumb}><Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">FAQs</span></nav>
        <p className="eyebrow">Ella’s Aesthetics · Help centre</p>
        <h1>Clinic & treatment FAQs</h1>
        <p className={styles.lead}>{faqCount} answers to help you explore skin care, laser hair removal, HydraFacial and other services, and plan your visit to Multan, Karachi or Bahawalpur.</p>
        <p className={styles.disclaimer}>General educational information, not medical advice. Your practitioner can assess your individual needs and explain appropriate treatment, risks and aftercare. Confirm availability with your branch.</p>
      </div>
    </section>
    <section className="section"><div className="container"><FaqDirectory /></div></section>
    <section className={styles.cta}><div className="container"><h2>Still have a question?</h2><p>Speak to the team at your nearest Ella’s Aesthetics clinic.</p><div className={styles.actions}><Link className="btn btn--light" href="/book">Book a consultation</Link><Link className="btn btn--onDark" href="/locations">Find your clinic</Link></div></div></section>
  </>;
}
