import Link from "next/link";
import type { PageQuestions } from "@/data/page-faqs";
import styles from "@/components/treatment/Faq.module.css";

type Props = { questions: PageQuestions; topic?: string; source?: {href:string;label:string} };
export default function PageFaq({questions,topic,source}:Props) {
  if (!questions.length) return null;
  return <section className="section section--soft" aria-labelledby="page-faq-title" data-page-faq>
    <div className="container">
      <div className="section-head"><p className="eyebrow">Frequently asked questions</p><h2 id="page-faq-title">{topic ? `Questions about ${topic}`:"Common questions"}</h2></div>
      <div className={styles.list}>{questions.map(([q,a])=><details className={styles.item} key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
      {source && <p style={{marginTop:"1rem"}}>General educational reference: <a href={source.href}>{source.label}</a>.</p>}
      <p style={{marginTop:"1.25rem"}}><Link href="/faq" className="btn btn--ghost">Explore all clinic FAQs</Link></p>
    </div>
  </section>;
}
