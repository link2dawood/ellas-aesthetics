import { pageCanonical } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/ui/PageHero";

export const metadata: Metadata = {
  ...pageCanonical("/about"),
  title: "About the clinic",
  description: "Learn about Ella’s Aesthetics, our three clinics and how to arrange a consultation.",
};

export default function AboutPage() {
  return <>
    <PageHero eyebrow="Ella’s Aesthetics" title="About the clinic" lead="Aesthetic and skin care in Multan, Karachi and Bahawalpur." />
    <section className="section" aria-labelledby="approach">
      <div className="container">
        <div className="section-head">
          <h2 id="approach">What to expect at a consultation</h2>
          <p>Tell the clinician what you’d like to address. You can ask about your options, what a procedure involves, possible risks and the aftercare before deciding whether to proceed.</p>
          <p>Our treatment range includes laser hair removal, Carbon Laser, facial treatments, peels, PRP and more. Multan is our main branch.</p>
        </div>
        <Link href="/services" className="btn btn--ghost">Explore treatments</Link>{" "}
        <Link href="/locations" className="btn btn--primary">Find a clinic</Link>
      </div>
    </section>
  </>;
}
