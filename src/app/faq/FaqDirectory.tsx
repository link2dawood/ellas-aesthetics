"use client";

import { useState } from "react";
import Link from "next/link";
import { faqCount, faqMatches, faqSections } from "@/data/faqs";
import styles from "./faq.module.css";

export default function FaqDirectory() {
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;
  const sections = faqSections.map(section => ({...section, matches: section.items.filter(([q, a]) => faqMatches(query, q, a, section.title))})).filter(section => section.matches.length > 0);
  const count = sections.reduce((total, section) => total + section.matches.length, 0);
  return <div className={styles.directory}>
      <div className={styles.search}>
        <label htmlFor="faq-search">Search questions</label>
        <div className={styles.searchRow}>
          <input id="faq-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Try laser, HydraFacial or Multan" />
          {searching && <button type="button" onClick={() => setQuery("")}>Clear</button>}
        </div>
        <p className={styles.result} role="status" aria-live="polite">{searching ? `${count} matching question${count === 1 ? "" : "s"}` : `${faqCount} questions across ${faqSections.length} topics`}</p>
      </div>
    <aside className={styles.sidebar} aria-label="FAQ topics">
      <h2>Browse topics</h2>
      <nav aria-label="Jump to FAQ topics"><ul>{sections.map(section => <li key={section.id}><a href={`#${section.id}`}><span>{section.title}</span><span className={styles.topicCount}>{section.matches.length}</span></a></li>)}</ul></nav>
      <div className={styles.ask}><p>Not sure what is right for you?</p><Link className="btn btn--primary" href="/book">Request consultation</Link></div>
    </aside>
    <div className={styles.content}>
      {count === 0 && <div className={styles.empty}><h2>No matching questions</h2><p>Try a treatment name or city, or <Link href="/contact">ask the clinic directly</Link>.</p><button type="button" className="btn btn--ghost" onClick={() => setQuery("")}>Show all questions</button></div>}
      {sections.map(section => <section className={styles.group} id={section.id} key={section.id} aria-labelledby={`${section.id}-title`}>
        <h2 id={`${section.id}-title`}>{section.title}</h2>
        <p className={styles.intro}>{section.intro}</p>
        {section.matches.map(([q,a]) => <details key={q} className={styles.item} open={searching || undefined}>
          <summary><h3>{q}</h3><span className={styles.toggle} aria-hidden="true" /></summary>
          <p>{a}</p>
        </details>)}
        {section.links && <div className={styles.related}><span>Explore further</span><ul>{section.links.map(link => <li key={link.href}><Link href={link.href}>{link.label} <span aria-hidden="true">↗</span></Link></li>)}</ul></div>}
        {section.sources && <div className={styles.sources}><span>General clinical references (not endorsements)</span><ul>{section.sources.map(link => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}</ul></div>}
      </section>)}
    </div>
  </div>;
}
