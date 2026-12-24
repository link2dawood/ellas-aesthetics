import PageFaq from "@/components/ui/PageFaq";
import { pageFaqs } from "@/data/page-faqs";
import { pageSeo } from "@/lib/seo";
import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import Locations from "@/components/home/Locations";
import MapSection from "@/components/home/MapSection";

export const metadata: Metadata = pageSeo("/locations");

export default function LocationsPage() {
  return <>
    <PageHero eyebrow="Visit Ella’s Aesthetics" title="Clinic locations" lead="Choose a clinic to see contacts, opening hours and directions." />
    <Locations />
    <MapSection />
  <PageFaq questions={pageFaqs.locations} />
    </>;
}
