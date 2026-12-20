import { pageCanonical } from "@/lib/seo";
import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import Locations from "@/components/home/Locations";
import MapSection from "@/components/home/MapSection";

export const metadata: Metadata = {
  ...pageCanonical("/locations"),
  title: "Clinic locations",
  description: "Explore Ella’s Aesthetics clinics in Multan, Karachi and Bahawalpur. Find maps, directions and contacts.",
};

export default function LocationsPage() {
  return <>
    <PageHero eyebrow="Visit Ella’s Aesthetics" title="Clinic locations" lead="Choose a clinic to see contacts, opening hours and directions." />
    <Locations />
    <MapSection />
  </>;
}
