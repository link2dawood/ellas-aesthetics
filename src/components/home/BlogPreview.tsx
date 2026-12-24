import Image from "next/image";
import Link from "next/link";
import { articles } from "@/data/articles";
import styles from "@/app/blog/editorial.module.css";
export default function BlogPreview() {
  return <section className="section section--soft" aria-labelledby="blog-preview">
    <div className="container">
      <div className="section-head"><p className="eyebrow">Skin care journal</p><h2 id="blog-preview">Make informed choices about your care</h2><p>Practical guides to choosing a clinic and preparing for your consultation.</p></div>
      <div className={styles.grid}>{articles.map(a=><article key={a.slug} className={styles.card}>
        <Image src={a.image} alt={a.imageAlt} width={640} height={360} />
        <p className="eyebrow">{a.category}</p><h3><Link href={`/blog/${a.slug}`}>{a.title}</Link></h3><p>{a.summary}</p>
      </article>)}</div><div className={styles.actions} style={{marginTop:"1.5rem"}}><Link href="/blog" className="btn btn--ghost">View all articles</Link></div>
    </div>
  </section>;
}
