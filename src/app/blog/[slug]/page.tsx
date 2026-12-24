import PageFaq from "@/components/ui/PageFaq";
import { blogFaqs } from "@/data/page-faqs";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHero from "@/components/ui/PageHero";
import { articles } from "@/data/articles";
import { breadcrumbStructuredData, pageSeo, siteOrigin } from "@/lib/seo";
import styles from "../editorial.module.css";
export function generateStaticParams(){return articles.map(a=>({slug:a.slug}));}
export const dynamicParams=false;
type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{const {slug}=await params;const a=articles.find(a=>a.slug===slug);if(!a)return {};return pageSeo(`/blog/${a.slug}`);}
export default async function Article({params}:Props){const {slug}=await params;const a=articles.find(a=>a.slug===slug);if(!a)notFound();
 const data=[breadcrumbStructuredData({label:"Blog",path:"/blog"},{label:a.title,path:`/blog/${a.slug}`}),{"@context":"https://schema.org","@type":"Article",headline:a.title,description:a.summary,mainEntityOfPage:`${siteOrigin}/blog/${a.slug}`,image:new URL(a.image,siteOrigin).href,author:{"@type":"Organization",name:"Ella’s Aesthetics",url:siteOrigin},publisher:{"@id":`${siteOrigin}/#organization`}}];
 return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(data).replace(/</g,"\\u003c")}}/><PageHero eyebrow={a.category} title={a.title} lead={a.summary} image={a.image} imageAlt={a.imageAlt}/><section className="section"><article className={`container ${styles.article}`}><p><Link href="/blog">← All articles</Link> · Ella’s Aesthetics</p>{a.sections.map(s=><section key={s.heading}><h2>{s.heading}</h2><p>{s.body}</p></section>)}<section><h2>Further reading</h2><p><a href={a.source.href}>{a.source.title}</a></p><p>This article provides general information, not individual medical advice. Consult a qualified medical professional for diagnosis, treatment suitability and personal guidance.</p></section><section><h2>Explore Ella’s Aesthetics</h2><ul>{a.links.map(l=><li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul><div className={styles.actions}><Link href="/book" className="btn btn--primary">Request a consultation</Link></div></section></article></section><PageFaq questions={blogFaqs[a.slug] ?? []} source={{href:a.source.href,label:a.source.title}} /></>
}
