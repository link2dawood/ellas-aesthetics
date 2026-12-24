import PageFaq from "@/components/ui/PageFaq";
import { pageFaqs } from "@/data/page-faqs";
import { pageSeo } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import PageHero from "@/components/ui/PageHero";
import Icon from "@/components/ui/Icon";
import { branchList } from "@/data/branches";
import { site } from "@/data/site";
import { whatsAppLink } from "@/lib/whatsapp";
import MapSection from "@/components/home/MapSection";
import styles from "./contact.module.css";

export const metadata: Metadata = pageSeo("/contact");

export default function ContactPage() {
  return <>
    <PageHero eyebrow="Contact Ella’s Aesthetics" title="How can we help?" lead="Connect with your preferred clinic, ask about treatments or arrange a consultation." image="/media/clinic-karachi-reception.webp" imageAlt="Ella’s Aesthetics Karachi reception" imageCaption="Our Karachi clinic">
      <div className={styles.actions}><a className="btn btn--whatsapp" href={whatsAppLink()} target="_blank" rel="noopener noreferrer">WhatsApp booking</a><Link href="/book" className={styles.heroLink}>Book appointment ↗</Link></div>
    </PageHero>
    <section className="section" aria-labelledby="contact-options"><div className="container">
      <div className="section-head"><p className="eyebrow">Get in touch</p><h2 id="contact-options">Choose your preferred way to contact us</h2><p>For appointment requests, use our booking form or WhatsApp. Your appointment is confirmed only after our team responds.</p></div>
      <ul className={styles.channels}>
        <li><Icon name="whatsapp" size={25}/><h3>WhatsApp booking</h3><p>One number for all three clinics.</p><a href={whatsAppLink()} target="_blank" rel="noopener noreferrer">{site.mainPhone} ↗</a></li>
        <li><Icon name="phone" size={25}/><h3>Call a clinic</h3><p>Reach the branch directly during opening hours.</p><a href="#branch-contacts">View branch numbers ↓</a></li>
        <li><Icon name="clock" size={25}/><h3>Multan opening hours</h3><p>Monday to Sunday. Confirm hours with other branches.</p><strong>{site.hours}</strong></li>
        <li><h3>General enquiries</h3><p>For non-urgent questions and website privacy requests.</p><a href="mailto:support@ellasaesthetics.pk">support@ellasaesthetics.pk</a></li>
      </ul>
    </div></section>
    <section className="section section--soft" aria-labelledby="branch-contacts"><div className="container">
      <div className="section-head"><h2 id="branch-contacts">Contact a branch</h2><p>Find the correct address, local phone number and directions to each clinic.</p></div>
      <ul className={styles.branches}>
        {branchList.map(branch => <li key={branch.slug}>
          {branch.photo && <figure className={styles.branchPhoto}><Image src={branch.photo} alt={branch.photoAlt ?? `Ella’s Aesthetics ${branch.photoCity ?? branch.city} reception`} style={{objectPosition: branch.photoPosition ?? "center"}} fill sizes="(max-width: 780px) 100vw, 33vw" />{branch.photoCity && <figcaption>Photo: {branch.photoCity} clinic</figcaption>}</figure>}
          <div className={styles.body}><h3>{branch.city}{branch.main ? " · Main branch" : ""}</h3><p>{branch.addr}</p><a href={branch.tel} className={styles.call}>Call {branch.phone}</a>
            <div className={styles.actions}><a href={branch.dir} className="btn btn--ghost" target="_blank" rel="noopener noreferrer">Get directions</a><a href={branch.igUrl} target="_blank" rel="noopener noreferrer">Instagram ↗</a><Link href={`/branches/${branch.slug}`}>Branch details ↗</Link></div>
          </div>
        </li>)}
      </ul>
      <Link href="/book" className="btn btn--primary">Book an appointment</Link>
    </div></section>
    <MapSection />
    <section className="section"><div className="container"><div className="section-head"><h2>Before you visit</h2><p>Tell us which branch and service you’re interested in. Please avoid sending sensitive medical details, identity documents or photographs by email or WhatsApp; discuss them directly with your clinician. For a medical emergency, seek immediate local medical assistance instead of using the website.</p><p><Link href="/privacy-policy" className={styles.textLink}>Read our privacy policy</Link> · <Link href="/terms-and-conditions" className={styles.textLink}>Website terms</Link></p></div></div></section>
  <PageFaq questions={pageFaqs.contact} />
    </>;
}
