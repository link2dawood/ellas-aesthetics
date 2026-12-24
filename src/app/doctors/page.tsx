import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import PageHero from "@/components/ui/PageHero";
import { branchList, branches } from "@/data/branches";
import { doctorProfiles } from "@/data/doctors";
import { site } from "@/data/site";
import { pageSeo } from "@/lib/seo";
import styles from "./doctors.module.css";

export const metadata: Metadata = pageSeo("/doctors");

const questions = [
  { question: "How can I find out who will see me?", answer: "Contact your preferred clinic before booking. Ask for the name, designation and qualifications of the clinician who will assess you, and who would carry out your proposed treatment." },
  { question: "Can I request a particular doctor or practitioner?", answer: "Ask the clinic about the clinician you would like to see and whether they are available at your chosen branch. The clinic will need to confirm your appointment." },
  { question: "What should I discuss during a consultation?", answer: "Explain your concerns, goals, medical history, medicines, allergies and previous procedures. Ask about suitability, alternatives, risks, expected recovery and aftercare before deciding on treatment." },
  { question: "Can I have a consultation before choosing a procedure?", answer: "Yes. You can request a consultation without choosing a treatment in advance. Your clinician can explain which options may be appropriate for you and when medical assessment is needed." },
  { question: "Do all three locations offer the same clinicians?", answer: "Clinic staffing and available appointments may vary by branch. Contact Multan, Karachi or Bahawalpur directly to confirm who is available for your preferred service." },
];

export default function DoctorsPage() {
  return <>
    <PageHero eyebrow="Our clinic team" title="Meet your care team" lead="Find the right contact for skin, hair and aesthetic consultations at Ella’s Aesthetics in Multan, Karachi and Bahawalpur.">
      <div className={styles.actions}>
        <Link href="/book" className="btn btn--primary">Book consultation</Link>
        <a href={`https://wa.me/${site.mainWhatsApp}`} className="btn btn--whatsapp" target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>
      </div>
    </PageHero>

    <section className="section" aria-labelledby="clinician-directory">
      <div className={`container ${styles.intro}`}>
        <div className={styles.copy}>
          <p className="eyebrow">Doctors &amp; practitioners</p>
          <h2 id="clinician-directory">Your consultation comes first</h2>
          <p>Knowing who will assess you and perform your procedure matters. {doctorProfiles.length === 0 ? "Our doctor and practitioner profiles will be added here after verification. For now, contact your preferred branch to confirm the name, designation, qualifications and availability of the clinician who would see you." : "Explore our verified care team below and contact the branch to confirm availability."}</p>
          <p>During your visit, ask about the experience relevant to your concern and the expected benefits, risks and alternatives. You can decide whether to proceed after you have had your questions answered.</p>
          <Link href="/services" className={styles.textLink}>Explore our treatments →</Link>
        </div>
        <figure className={styles.photo}>
          <Image src="/media/clinic-multan-reception.webp" alt="Reception area at Ella’s Aesthetics Multan" width={640} height={480} sizes="(max-width: 780px) 100vw, 45vw" />
          <figcaption>Our Multan clinic reception</figcaption>
        </figure>
      </div>
    </section>

    {doctorProfiles.length > 0 && <section className="section section--soft" aria-labelledby="doctor-profiles">
      <div className="container">
        <div className="section-head"><p className="eyebrow">Meet the team</p><h2 id="doctor-profiles">Doctors and practitioners</h2></div>
        <div className={styles.profiles}>
          {doctorProfiles.map(doctor => <article className={styles.profile} key={doctor.id}>
            <Image src={doctor.portrait.src} alt={doctor.portrait.alt} width={480} height={520} sizes="(max-width: 780px) 100vw, 33vw" />
            <div className={styles.profileCopy}><h3>{doctor.name}</h3><p className={styles.designation}>{doctor.designation}</p>
              <p>{doctor.qualifications.join(" · ")}</p>
              {doctor.bio && <p>{doctor.bio}</p>}
              {doctor.registration && <p>{doctor.registration.authority}: {doctor.registration.number}</p>}
              <div className={styles.actions}>{doctor.branches.map(slug => <Link key={slug} href={`/branches/${slug}#book`} className={styles.textLink}>Contact {branches[slug].city} →</Link>)}</div>
            </div>
          </article>)}
        </div>
      </div>
    </section>}
    <section className="section section--soft" aria-labelledby="team-locations">
      <div className="container">
        <div className="section-head">
          <p className="eyebrow">Choose your location</p>
          <h2 id="team-locations">Speak to your clinic</h2>
          <p>Ask your branch who is available for your consultation or treatment.</p>
        </div>
        <div className={styles.branches}>
          {branchList.map(branch => (
            <article className={styles.branch} key={branch.slug}>
              <h3>{branch.city}</h3>
              <p>{branch.addr}</p>
              <a className={styles.phone} href={branch.tel}>{branch.phone}</a>
              <Link href={`/branches/${branch.slug}`} className={styles.textLink}>View clinic details →</Link>
            </article>
          ))}
        </div>
      </div>
    </section>

    <section className="section" aria-labelledby="doctors-faq">
      <div className={`container ${styles.faq}`}>
        <div className="section-head">
          <p className="eyebrow">Before you visit</p>
          <h2 id="doctors-faq">Questions about your care team</h2>
        </div>
        {questions.map(({question, answer}) => (
          <details key={question} className={styles.question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
        <div className={styles.actions}>
          <Link href="/book" className="btn btn--primary">Book consultation</Link>
          <Link href="/faq" className="btn btn--ghost">View all FAQs</Link>
        </div>
      </div>
    </section>
  </>;
}
