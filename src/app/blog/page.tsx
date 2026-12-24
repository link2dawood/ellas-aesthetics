import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import BlogPreview from "@/components/home/BlogPreview";
import { pageCanonical } from "@/lib/seo";
export const metadata: Metadata = {...pageCanonical("/blog"), title:"Skin care and aesthetic clinic blog", description:"Explore helpful guides to aesthetic clinics, skin care, dermatology and laser hair removal in Multan, from Ella’s Aesthetics."};
export default function Blog(){return <><PageHero eyebrow="Ella’s skin care journal" title="Skin care and aesthetic treatment guides" lead="Explore practical advice for choosing a clinic and preparing for a consultation." image="/media/clinic-multan-reception.webp" imageAlt="Ella’s Aesthetics Multan clinic" /><BlogPreview /></>}
