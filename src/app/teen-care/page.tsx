import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/ui/PageHero";
import { branches } from "@/data/branches";
import { pageSeo } from "@/lib/seo";
import { whatsAppLink } from "@/lib/whatsapp";
import styles from "./teen-care.module.css";

export const metadata: Metadata = pageSeo("/teen-care");

const branch = branches.multan;
const bookingHref = "/branches/multan#book";
const concerns = [
  { title: "Teen acne & marks", body: "Breakouts and the marks they leave can be frustrating. Discuss persistent acne, painful spots, dark marks and the difference between marks and scars with a qualified clinician. Avoid picking at spots.", action: "Ask about an acne consultation" },
  { title: "Oily skin & blackheads", body: "Oil production can increase during puberty. A gentle routine is often a useful starting point; harsh scrubs or squeezing can irritate the skin. Ask which products are suitable for your age and skin.", action: "Ask about a skin consultation" },
  { title: "Teen hair fall", body: "Shedding and hair loss have many possible causes. A pediatrician or other qualified clinician can assess ongoing hair loss and advise whether specialist care is needed. Sudden patchy loss or scalp pain or inflammation warrants prompt assessment.", action: "Ask about a hair and scalp consultation" },
] as const;

const steps = [
  { title: "Reach out", body: "Call the Multan clinic or message on WhatsApp to ask about a consultation. Share only what is needed to arrange the visit." },
  { title: "Private consultation", body: "Ask for a discreet setting to talk about your concern and what information may need to be shared. A parent or guardian may need to attend or consent, depending on age and applicable requirements." },
  { title: "Clear explanation", body: "Ask a qualified clinician to explain the possible causes, options, risks, and whether any further assessment or referral is needed." },
  { title: "Your choice", body: "You can ask questions, take time to decide, or decline proposed care. The clinician must assess suitability and obtain any necessary consent before proceeding." },
] as const;

const faqs = [
  { q: "Is acne common during the teenage years?", a: "Yes, hormonal changes often increase skin oil during puberty. Breakouts are common and not a personal failing. Persistent, painful or scarring acne deserves medical assessment." },
  { q: "Can I squeeze blackheads or pimples?", a: "Avoid squeezing and harsh scrubbing. They may irritate skin and increase the chance of marks or scars." },
  { q: "What is a simple teen skin care routine?", a: "Consider gentle cleansing, a suitable moisturizer and sun protection. Ask a qualified clinician before introducing stronger products or medications, especially if skin is already irritated." },
  { q: "Are dark marks after acne the same as scars?", a: "Not always. Flat discoloration after breakouts differs from changes in skin texture. A clinician can assess persistent marks and explain appropriate options." },
  { q: "When should I ask a doctor about teen hair loss?", a: "Speak to a pediatrician or a qualified medical clinician if hair loss continues. Seek prompt assessment for sudden bald patches or a sore or inflamed scalp." },
  { q: "Can I ask for a private discussion at the Multan clinic?", a: "Yes, ask the clinic about a discreet consultation when arranging your visit. Privacy has limits; staff can explain consent, safeguarding and any information that must be shared with a parent or guardian." },
  { q: "Do I need to decide on treatment at the first visit?", a: "No. A consultation is an opportunity to understand your concern and options. Any treatment needs clinical assessment and appropriate consent." },
  { q: "How do I arrange a visit, and what should I share online?", a: "Call or message the clinic to arrange a consultation, ideally with a trusted adult if you are under 18. Do not send medical photos, detailed health information or personal identification over messaging channels." },
] as const;

export default function TeenCarePage() {
  return <>
    <PageHero eyebrow="Teen Care · Multan" title="Teen skin and hair care in Multan" lead="Questions about breakouts, oily skin, marks or hair shedding? Start with a calm, respectful conversation.">
      <div className={styles.actions}>
        <a href={branch.tel} className="btn btn--primary">Call for a private consultation</a>
        <a href={whatsAppLink()} target="_blank" rel="noopener noreferrer" className="btn btn--whatsapp">Chat on WhatsApp</a>
      </div>
      <p className={styles.heroNote}>Ask about clinician availability and any parent or guardian consent requirements before your visit.</p>
    </PageHero>
    <section className="section" aria-labelledby="teen-concerns"><div className="container">
      <div className="section-head"><p className="eyebrow">Skin & hair concerns</p><h2 id="teen-concerns">Support for everyday changes</h2><p>Your skin and hair can change as you grow. These are concerns to discuss with a qualified clinician, not a list of cosmetic procedures for teenagers.</p></div>
      <div className={styles.concerns}>
        {concerns.map((concern, index) => <article key={concern.title} className={styles.concern}><span className={styles.number} aria-hidden="true">0{index + 1}</span><h3>{concern.title}</h3><p>{concern.body}</p><Link href={bookingHref} className={styles.textLink}>{concern.action} →</Link></article>)}
      </div>
    </div></section>
    <section className="section section--soft" aria-labelledby="first-visit"><div className="container">
      <div className="section-head"><p className="eyebrow">Your first visit</p><h2 id="first-visit">One step at a time</h2><p>There is no need to commit to a procedure just to learn about your options.</p></div>
      <ol className={styles.steps}>
        {steps.map((step, index) => <li key={step.title}><span className={styles.number} aria-hidden="true">0{index + 1}</span><h3>{step.title}</h3><p>{step.body}</p></li>)}
      </ol>
    </div></section>
    <section className="section" aria-labelledby="care-team"><div className={`container ${styles.clinic}`}>
      <div><p className="eyebrow">Medical guidance</p><h2 id="care-team">Speak with a qualified clinician</h2><p>Learn more about our clinic team, and ask which clinician is available to assess your particular concern. If medical care outside the clinic is needed, ask about an appropriate referral.</p><Link href="/doctors" className="btn btn--ghost">Explore our doctors</Link></div>
      <div className={styles.address}><h3>Ella’s Aesthetics, Multan</h3><p>{branch.addr}</p><div className={styles.actions}><Link href="/branches/multan" className="btn btn--primary">Visit Multan clinic</Link><a href={branch.dir} target="_blank" rel="noopener noreferrer" className={styles.textLink}>Get directions ↗</a></div></div>
    </div></section>
    <section className="section section--soft" aria-labelledby="teen-faq"><div className="container">
      <div className="section-head"><p className="eyebrow">Questions & answers</p><h2 id="teen-faq">Teen care FAQs</h2><p>General information for teenagers and families. It does not replace individual medical advice.</p></div>
      <div className={styles.faqs}>{faqs.map(faq => <details key={faq.q}><summary>{faq.q}</summary><p>{faq.a}</p></details>)}</div>
      <div className={styles.sources}><h3>Further reading</h3><ul><li><a href="https://www.aad.org/news/dermatologist-guide-skincare" target="_blank" rel="noopener noreferrer">American Academy of Dermatology: skin care for growing children and teens</a></li><li><a href="https://www.aad.org/public/diseases/acne/really-acne/symptoms" target="_blank" rel="noopener noreferrer">American Academy of Dermatology: signs of acne</a></li><li><a href="https://www.healthychildren.org/English/health-issues/conditions/skin/Pages/Hair-Loss-Alopecia.aspx" target="_blank" rel="noopener noreferrer">American Academy of Pediatrics: hair loss in children</a></li></ul><Link href="/faq" className={styles.textLink}>View all clinic FAQs →</Link></div>
    </div></section>
    <section className="section" aria-labelledby="plan-teen"><div className={`container ${styles.final}`}><h2 id="plan-teen">Ready to ask a question?</h2><p>Arrange a consultation at our Multan branch. Availability and suitability are confirmed by the clinic.</p><div className={styles.actions}><a className="btn btn--primary" href={branch.tel}>Call {branch.phone}</a><a className="btn btn--whatsapp" href={whatsAppLink()} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a><Link href={bookingHref} className={styles.textLink}>Booking options →</Link></div></div></section>
  </>;
}
