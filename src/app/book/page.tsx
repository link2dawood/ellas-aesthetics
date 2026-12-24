import PageFaq from "@/components/ui/PageFaq";
import { pageFaqs } from "@/data/page-faqs";
import { pageSeo } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/ui/PageHero";
import BookingForm from "@/components/booking/BookingForm";

export const metadata: Metadata = pageSeo("/book");

export default function BookingPage() {
  return <>
    <PageHero eyebrow="Appointments" title="Book an appointment" lead="Choose a clinic, treatment and preferred time. Request an appointment and the clinic team will confirm availability." />
    <section className="section" aria-label="Appointment request">
      <div className="container">
        <BookingForm heading="Your appointment details" />
        <p>Need help planning your visit? <Link className="btn btn--ghost" href="/locations">View locations</Link>{" "}<Link className="btn btn--ghost" href="/faq">Appointment FAQ</Link></p>
      </div>
    </section>
  <PageFaq questions={pageFaqs.book} />
    </>;
}
