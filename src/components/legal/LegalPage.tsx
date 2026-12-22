import PageHero from "@/components/ui/PageHero";
import Link from "next/link";
import styles from "./LegalPage.module.css";

export function LegalPage({title, lead, sections, children}:{title:string;lead:string;sections:readonly {title:string;id:string;body:React.ReactNode}[];children?:React.ReactNode}) {
  return <><PageHero eyebrow="Website information" title={title} lead={lead}/><section className="section"><div className={`container ${styles.layout}`}>
    <nav className={styles.contents} aria-label={`${title} contents`}><h2>On this page</h2><ol>{sections.map(section=><li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>)}</ol></nav>
    <article className={styles.article}><p className={styles.updated}>Last updated: 22 December 2026</p>{sections.map(section=><section key={section.id} id={section.id}><h2>{section.title}</h2>{section.body}</section>)}{children}<p className={styles.back}><Link href="/contact">Contact Ella’s Aesthetics</Link></p></article>
  </div></section></>;
}
