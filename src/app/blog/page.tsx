import PageFaq from "@/components/ui/PageFaq";
import { pageFaqs } from "@/data/page-faqs";
import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import BlogPreview from "@/components/home/BlogPreview";
import { pageSeo } from "@/lib/seo";
export const metadata: Metadata = pageSeo("/blog");
export default function Blog(){return <><PageHero eyebrow="Ella’s skin care journal" title="Skin care and aesthetic treatment guides" lead="Explore practical advice for choosing a clinic and preparing for a consultation." image="/media/clinic-multan-reception.webp" imageAlt="Ella’s Aesthetics Multan clinic" /><BlogPreview /><PageFaq questions={pageFaqs.blog} />
    </>}
