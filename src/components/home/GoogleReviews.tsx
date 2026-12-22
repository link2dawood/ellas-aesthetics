"use client";

import { useRef, useState } from "react";
import { branchList, branches } from "@/data/branches";
import styles from "./GoogleReviews.module.css";

// Public Google Maps reviews checked on 22 December 2026: short, exact excerpts
// about service and environment only. No patient names, photos or medical claims.
const testimonials = [
  { branch: "multan", text: "The staff was very cooperative, friendly, and professional.", stars: 5 },
  { branch: "karachi", text: "The service was excellent, and the staff was highly professional.", stars: 5 },
  { branch: "bahawalpur", text: "The clinic itself was clean, well-maintained, and had a comfortable environment.", stars: 5 },
] as const;

const reviewSnapshot = {
  multan: { rating: "4.7", count: 779 },
  karachi: { rating: "4.7", count: 533 },
  bahawalpur: { rating: "4.7", count: 412 },
} as const;

export default function GoogleReviews() {
  const [active, setActive] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const move = (delta: number) => setActive(index => (index + delta + testimonials.length) % testimonials.length);

  return (
    <section className={styles.section} aria-labelledby="google-reviews-title">
      <div className="container">
        <div className={styles.heading}>
          <p className="eyebrow">Client testimonials</p>
          <h2 id="google-reviews-title">What clients say about Ella’s</h2>
          <p className={styles.intro}>Read selected customer feedback and explore all reviews on Google Maps.</p>
        </div>
        <div className={styles.carousel} aria-label="Customer testimonial slider" role="region"
          onKeyDown={event => { if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); move(event.key === "ArrowRight" ? 1 : -1); } }}>
          <button type="button" className={styles.arrow} aria-label="Previous testimonial" onClick={() => move(-1)}>‹</button>
          <div className={styles.slides} aria-live="polite"
            onTouchStart={event => { const point = event.touches[0]; touch.current = point && event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null; }}
            onTouchCancel={() => { touch.current = null; }}
            onTouchEnd={event => {
              const start = touch.current; touch.current = null;
              if (!start) return;
              const point = event.changedTouches[0];
              if (!point) return;
              const dx = point.clientX - start.x, dy = point.clientY - start.y;
              if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.3) move(dx < 0 ? 1 : -1);
            }}>
            {testimonials.map((testimonial, index) => (
              <figure key={testimonial.branch} className={styles.testimonial} hidden={index !== active}>
                <span className={styles.stars} aria-label={`${testimonial.stars} out of 5 stars`}>★★★★★</span>
                <blockquote>“{testimonial.text}”</blockquote>
                <figcaption>
                  <span>Google Maps reviewer · {branches[testimonial.branch].city}</span>
                  <a href={branches[testimonial.branch].map} target="_blank" rel="noopener noreferrer">Read original branch reviews ↗</a>
                </figcaption>
              </figure>
            ))}
          </div>
          <button type="button" className={styles.arrow} aria-label="Next testimonial" onClick={() => move(1)}>›</button>
          <div className={styles.dots} aria-label="Choose a testimonial">
            {testimonials.map((item, index) => <button type="button" key={item.branch} aria-label={`Show ${branches[item.branch].city} testimonial`} aria-pressed={index === active} onClick={() => setActive(index)}><span /></button>)}
          </div>
        </div>
        <ul className={styles.branches}>
          {branchList.map(branch => {
            const review = reviewSnapshot[branch.slug];
            return (
              <li key={branch.slug} className={styles.card}>
                <div className={styles.cardTop}>
                  <strong>{branch.city}</strong>
                  <span className={styles.rating} aria-label={`${review.rating} out of 5 stars`}><span aria-hidden="true">★</span> {review.rating}/5</span>
                </div>
                <p className={styles.count}>{review.count} Google Maps reviews</p>
                <a href={branch.map} target="_blank" rel="noopener noreferrer" aria-label={`Read ${branch.city} clinic reviews on Google Maps`}>
                  Read all Google reviews <span aria-hidden="true">↗</span>
                </a>
              </li>
            );
          })}
        </ul>
        <p className={styles.source}>Source: Google Maps · Selected review excerpts, ratings and counts checked 22 December 2026. Visit each listing for the latest reviews.</p>
      </div>
    </section>
  );
}
