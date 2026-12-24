"use client";

import { useEffect, useRef, useState } from "react";
import { branchList, branches } from "@/data/branches";
import { useBranchPreference } from "@/components/branch/BranchPreference";
import { testimonialWindow } from "@/lib/testimonial-pagination";
import styles from "./GoogleReviews.module.css";
import { testimonials, reviewSnapshot, reviewSnapshotDate } from "@/data/testimonials";
import Link from "next/link";

export default function GoogleReviews({ dedicated = false }: { dedicated?: boolean }) {
  const { activeBranch } = useBranchPreference();
  const branch = branches[activeBranch];
  return (
    <section className={styles.section} aria-labelledby="google-reviews-title">
      <div className="container">
        <div className={styles.heading}>
          <p className="eyebrow">{dedicated ? "Selected clinic reviews" : "Client testimonials"}</p>
          <h2 id="google-reviews-title">What clients say about Ella’s {branch.city}</h2>
          <p className={styles.intro}>Showing feedback from {branch.city}. Choose a different branch in the top bar to explore its reviews.</p>
        </div>
        <ReviewCarousel key={activeBranch} activeBranch={activeBranch} />
        <ul className={styles.branches}>
          {branchList.map(b => {
            const review = reviewSnapshot[b.slug];
            return (
              <li key={b.slug} className={styles.card} hidden={b.slug !== activeBranch}>
                <div className={styles.cardTop}>
                  <strong>{b.city} clinic</strong>
                  <span className={styles.rating} aria-label={`${review.rating} out of 5 stars`}><span aria-hidden="true">★</span> {review.rating}/5</span>
                </div>
                <p className={styles.count}>{review.count} Google Maps reviews</p>
                <a href={b.map} target="_blank" rel="noopener noreferrer" aria-label={`Read ${b.city} clinic reviews on Google Maps`}>
                  Read all {b.city} Google Maps reviews <span aria-hidden="true">↗</span>
                </a>
              </li>
            );
          })}
        </ul>
        <div className={styles.actions}>
          {dedicated ? <><Link href={`/branches/${activeBranch}`} className="btn btn--ghost">Visit the {branch.city} clinic page</Link><Link href="/book" className="btn btn--primary">Book consultation</Link></> : <Link href="/testimonials" className="btn btn--ghost">Explore all client testimonials</Link>}
        </div>
        <p className={styles.source}>Source: Google Maps · Selected excerpts and summaries checked 22 December 2026; ratings and counts checked {reviewSnapshotDate}. Visit each listing for the latest reviews. Experiences vary and do not guarantee clinical outcomes.</p>
      </div>
    </section>
  );
}

function ReviewCarousel({ activeBranch }: { activeBranch: keyof typeof branches }) {
  const [group, setGroup] = useState(0);
  const [perView, setPerView] = useState(3);
  const selected = testimonials.map((review, index) => ({ review, index })).filter(({ review }) => review.branch === activeBranch);
  const window = testimonialWindow(selected.length, perView, group);
  useEffect(() => {
    const query = matchMedia("(max-width: 820px)");
    const resize = () => { setPerView(query.matches ? 1 : 3); setGroup(0); };
    resize(); query.addEventListener("change", resize);
    return () => query.removeEventListener("change", resize);
  }, []);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const move = (delta: number) => setGroup(current => testimonialWindow(selected.length, perView, current + delta).group);

  return (
    <div className={styles.carousel} data-review-branch={activeBranch} aria-label="Customer testimonial slider" role="region"
      onKeyDown={event => { if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); move(event.key === "ArrowRight" ? 1 : -1); } }}>
      <button type="button" className={styles.arrow} aria-label="Previous testimonial" onClick={() => move(-1)}>‹</button>
      <div className={styles.slides} aria-live="polite"
        onTouchStart={event => { const point = event.touches[0]; touch.current = point && event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null; }}
        onTouchCancel={() => { touch.current = null; }}
        onTouchEnd={event => {
          const start = touch.current; touch.current = null;
          const point = event.changedTouches[0]; if (!start || !point) return;
          const dx = point.clientX - start.x, dy = point.clientY - start.y;
          if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.3) move(dx < 0 ? 1 : -1);
        }}>
        {testimonials.map((testimonial, index) => {
          const position = selected.findIndex(entry => entry.index === index);
          const shown = position >= window.start && position < window.end;
          return <figure key={index} data-review-index={index} data-review-city={testimonial.branch} data-slot={position - window.start} className={styles.testimonial} hidden={!shown}>
            <span className={styles.stars} aria-hidden="true">★★★★★</span>
            <blockquote>{testimonial.quote ? `“${testimonial.text}”` : testimonial.text}</blockquote>
            <figcaption>
              <span>Google Maps reviewer · {branches[testimonial.branch].city}</span>
              <span>{testimonial.quote ? "Review excerpt" : "Review summary"}</span>
              <a href={branches[testimonial.branch].map} target="_blank" rel="noopener noreferrer">Original branch reviews ↗</a>
            </figcaption>
          </figure>;
        })}
      </div>
      <button type="button" className={styles.arrow} aria-label="Next testimonial" onClick={() => move(1)}>›</button>
      <div className={styles.dots} aria-label="Choose a testimonial group">
        {Array.from({ length: window.groups }, (_, index) => <button type="button" key={index} aria-label={`Show testimonial group ${index + 1}`} aria-pressed={window.group === index} onClick={() => setGroup(index)}><span /></button>)}
        <span className={styles.counter}>{window.start + 1}{perView > 1 ? `–${window.end}` : ""} of {selected.length} reviews</span>
      </div>
    </div>
  );
}
