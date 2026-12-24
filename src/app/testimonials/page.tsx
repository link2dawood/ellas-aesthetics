import PageFaq from "@/components/ui/PageFaq";
import { pageFaqs } from "@/data/page-faqs";
import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import GoogleReviews from "@/components/home/GoogleReviews";
import { pageSeo } from "@/lib/seo";

export const metadata: Metadata = pageSeo("/testimonials");

export default function Testimonials() {
  return <>
    <PageHero
      eyebrow="Client feedback"
      title="What clients say about Ella’s Aesthetics"
      lead="Explore genuine feedback from your selected clinic, with links to the original Google Maps reviews."
      image="/media/clinic-multan-reception.webp"
      imageAlt="Ella’s Aesthetics reception in Multan"
    />
    <GoogleReviews dedicated />
  <PageFaq questions={pageFaqs.testimonials} />
    </>;
}
