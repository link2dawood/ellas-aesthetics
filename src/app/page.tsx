import PageFaq from "@/components/ui/PageFaq";
import { pageFaqs } from "@/data/page-faqs";
import { homeStructuredData, pageSeo } from "@/lib/seo";
import BlogPreview from "@/components/home/BlogPreview";
import GoogleReviews from "@/components/home/GoogleReviews";
import Hero from "@/components/home/Hero";
import About from "@/components/home/About";
import ServicesGrid from "@/components/home/ServicesGrid";
import InstagramReels from "@/components/home/InstagramReels";
import ConsultCta from "@/components/home/ConsultCta";
import Locations from "@/components/home/Locations";
import MapSection from "@/components/home/MapSection";
import BookingForm from "@/components/booking/BookingForm";

export const metadata = pageSeo("/");

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(homeStructuredData()).replace(/</g, "\\u003c"),
      }} />
      <Hero />
      <About />
      <ServicesGrid />
      <InstagramReels />
      <GoogleReviews />
      <BlogPreview />
      <ConsultCta />

      <section className="section" id="book">
        <div className="container">
          <p className="eyebrow">Appointment</p>
          <BookingForm />
        </div>
      </section>

      <Locations showAllLink />
      <MapSection />
    <PageFaq questions={pageFaqs.home} />
    </>
  );
}
