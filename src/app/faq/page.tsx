import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/ui/PageHero";
import { branchList } from "@/data/branches";
import { pageCanonical } from "@/lib/seo";
import styles from "@/app/site-map/directory.module.css";

export const metadata: Metadata = {
  ...pageCanonical("/faq"),
  title: "Appointment & Clinic FAQ",
  description: "Find out how to request an appointment, what to ask at a consultation, and how to reach Ella’s Aesthetics in Multan, Karachi or Bahawalpur.",
};

export default function FAQ() {
  return (
    <>
      <PageHero eyebrow="Plan your visit" title="Appointments and clinic FAQ" lead="What to know before you contact us or visit a clinic." />
      <section className="section">
        <div className={`container ${styles.layout}`}>
          <div className={styles.group}>
            <h2>How do I request an appointment?</h2>
            <p>On the <Link href="/book">appointment page</Link>, choose your clinic, treatment and preferred time. The form can prepare a WhatsApp message. Open WhatsApp and send the message to the clinic, or call the branch directly.</p>
            <h2>Is my preferred time confirmed?</h2>
            <p>No. Your selected time is a request. Wait for the clinic to confirm your appointment before travelling. If you need to change your request, contact the branch or reply in your WhatsApp conversation.</p>
            <h2>What should I ask at a consultation?</h2>
            <p>Explain the treatment you are considering and what you hope to achieve. Ask what the procedure involves, how the clinic checks suitability, what risks or alternatives to consider, and what aftercare to expect. Our <Link href="/services">treatment guides</Link> can help you prepare questions.</p>
          </div>
          <div className={styles.group}>
            <h2>Which clinic should I contact?</h2>
            <p>Choose the branch you can visit and ask whether it offers the treatment you want. Each clinic page gives the local number, street address and directions.</p>
            <ul>
              {branchList.map((branch) => (
                <li key={branch.slug}>
                  <Link href={`/branches/${branch.slug}`}>{branch.city} clinic</Link>: <a href={branch.tel}>{branch.phone}</a>
                </li>
              ))}
            </ul>
            <h2>Where can I read client feedback?</h2>
            <p>Our <Link href="/#google-reviews-title">client feedback section</Link> has selected feedback and links to each clinic’s original Google Maps reviews.</p>
            <h2>Where can I read about my booking details?</h2>
            <p>See our <Link href="/privacy-policy">privacy policy</Link> for how appointment information is handled. For other questions, visit <Link href="/contact">Contact</Link>.</p>
          </div>
        </div>
      </section>
    </>
  );
}
