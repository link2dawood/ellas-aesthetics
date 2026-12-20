import Hero from "@/components/home/Hero";
import About from "@/components/home/About";
import ServicesGrid from "@/components/home/ServicesGrid";
import Reviews from "@/components/home/Reviews";
import InstagramReels from "@/components/home/InstagramReels";
import ConsultCta from "@/components/home/ConsultCta";
import Locations from "@/components/home/Locations";
import MapSection from "@/components/home/MapSection";
import BookingForm from "@/components/booking/BookingForm";

export default function HomePage() {
  return (
    <>
      <Hero />
      <About />
      <ServicesGrid />
      <Reviews />
      <InstagramReels />
      <ConsultCta />

      <section className="section" id="book">
        <div className="container">
          <p className="eyebrow">Appointment</p>
          <BookingForm />
        </div>
      </section>

      <Locations />
      <MapSection />
    </>
  );
}
