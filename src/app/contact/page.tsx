import { pageCanonical } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/ui/PageHero";
import { branchList } from "@/data/branches";
import { site } from "@/data/site";
import { whatsAppLink } from "@/lib/whatsapp";
import styles from "./contact.module.css";

export const metadata: Metadata = {
  ...pageCanonical("/contact"),
  title: "Contact us",
  description: "Find clinic phone numbers, WhatsApp, opening hours and directions for Ella’s Aesthetics.",
};

export default function ContactPage() {
  return <>
    <PageHero eyebrow="Ella’s Aesthetics" title="Contact us" lead={`Call a branch or message our central booking team on WhatsApp. Clinic hours: ${site.hours}.`}>
      <a className="btn btn--light" href={whatsAppLink()} target="_blank" rel="noopener noreferrer">WhatsApp booking</a>
    </PageHero>
    <section className="section" aria-labelledby="branch-contacts">
      <div className="container">
        <div className="section-head"><h2 id="branch-contacts">Contact a branch</h2></div>
        <ul className={styles.branches}>
          {branchList.map(branch => <li key={branch.slug}>
            <h3>{branch.city}{branch.main ? " · Main branch" : ""}</h3>
            <p>{branch.addr}</p>
            <p><a href={branch.tel}>Call {branch.phone}</a></p>
            <div className={styles.actions}>
              <a href={branch.dir} className="btn btn--ghost" target="_blank" rel="noopener noreferrer">Get directions</a>
              <Link href={`/branches/${branch.slug}`}>Branch details</Link>
            </div>
          </li>)}
        </ul>
        <Link href="/book" className="btn btn--primary">Book an appointment</Link>
      </div>
    </section>
  </>;
}
