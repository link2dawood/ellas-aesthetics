import PageFaq from "@/components/ui/PageFaq";
import { pageFaqs } from "@/data/page-faqs";
import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/ui/PageHero";
import { articles } from "@/data/articles";
import { branchList } from "@/data/branches";
import { localTreatmentContent, localTreatmentRoutes } from "@/data/local-treatments";
import { treatmentList } from "@/data/treatments";
import { pageSeo } from "@/lib/seo";
import styles from "./directory.module.css";

export const metadata: Metadata = pageSeo("/site-map");

const links = [
  ["/", "Home"], ["/about", "About us"], ["/doctors", "Our doctors"], ["/locations", "All locations"],
  ["/contact", "Contact"], ["/faq", "Appointment and clinic FAQ"], ["/book", "Appointment information"],
  ["/gallery", "Gallery"], ["/testimonials", "Client testimonials"], ["/blog", "Skin care blog"], ["/reels", "Treatment reels"],
  ["/privacy-policy", "Privacy policy"], ["/terms-and-conditions", "Terms and conditions"],
] as const;

export default function SiteMap() {
  return (
    <>
      <PageHero eyebrow="Website directory" title="Site map" lead="Find a treatment, plan a clinic visit or go straight to the page you need." />
      <section className="section">
        <div className={`container ${styles.layout}`}>
          <div className={styles.group}>
            <h2>Explore the website</h2>
            <ul>{links.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
            <p><a href="/sitemap.xml">XML sitemap</a> · <a href="/llms.txt">Plain-text site guide</a></p>
          </div>
          <div className={styles.group}>
            <h2>Treatments</h2>
            <ul>
              <li><Link href="/services">All treatments</Link></li>
              <li><Link href="/teen-care">Teen skin and hair care</Link></li>
              {treatmentList.map((item) => <li key={item.slug}><Link href={`/treatments/${item.slug}`}>{item.name}</Link></li>)}
            </ul>
          </div>
          <div className={styles.group}><h2>Clinical care guides</h2><ul>{articles.map(article => <li key={article.slug}><Link href={`/blog/${article.slug}`}>{article.title}</Link></li>)}</ul></div>
          {branchList.map((branch) => (
            <div className={styles.group} key={branch.slug}>
              <h2>{branch.city}</h2>
              <ul>
                <li><Link href={`/branches/${branch.slug}`}>{branch.city} clinic, contact and directions</Link></li>
                {localTreatmentRoutes.filter(({ city }) => city === branch.slug).map(({ slug, path }) => (
                  <li key={path}><Link href={path}>{localTreatmentContent[slug].name} in {branch.city}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <PageFaq questions={pageFaqs.sitemap} />
    </>
  );
}
