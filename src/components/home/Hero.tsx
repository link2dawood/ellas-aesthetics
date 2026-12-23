"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { treatmentList } from "@/data/treatments";
import { slideIndex, swipeDirection } from "@/lib/carousel";
import styles from "./Hero.module.css";

const slides = [
  {
    slug: "intro",
    name: "Look good. Feel confident.",
    lead: "Explore aesthetic treatments for your natural beauty in Multan, Karachi and Bahawalpur.",
    approvedImage: { src: "/media/ellas-hero-banner-photo.webp", position: "center 45%", illustrative: true },
  },
  ...treatmentList,
];

export default function Hero() {
  const [index, setIndex] = useState(0);
  const [reduced, setReduced] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(false);
  const hero = useRef<HTMLElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const slide = slides[index] ?? slides[0]!;

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => setReduced(query.matches);
    const visibility = () => setPageVisible(document.visibilityState === "visible");
    motion();
    visibility();
    query.addEventListener("change", motion);
    document.addEventListener("visibilitychange", visibility);
    const observer = new IntersectionObserver(([entry]) => setVisible((entry?.intersectionRatio ?? 0) >= .35), { threshold: .35 });
    if (hero.current) observer.observe(hero.current);
    return () => {
      query.removeEventListener("change", motion);
      document.removeEventListener("visibilitychange", visibility);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!playing || reduced || hovered || !visible || !pageVisible) return;
    const timer = window.setInterval(() => setIndex(i => slideIndex(i + 1, slides.length)), 6500);
    return () => window.clearInterval(timer);
  }, [playing, reduced, hovered, visible, pageVisible]);

  function pick(next: number) {
    setPlaying(false);
    setIndex(slideIndex(next, slides.length));
  }

  return (
    <section
      ref={hero}
      className={styles.hero}
      aria-labelledby="home-title"
      aria-roledescription="carousel"
      data-slide={slide.slug}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setPlaying(false)}
      onPointerDown={() => setPlaying(false)}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          pick(index + (event.key === "ArrowRight" ? 1 : -1));
        }
      }}
      onTouchStart={(event) => {
        const point = event.touches[0];
        touch.current = event.touches.length === 1 && point ? { x: point.clientX, y: point.clientY } : null;
      }}
      onTouchCancel={() => { touch.current = null; }}
      onTouchEnd={(event) => {
        const start = touch.current;
        touch.current = null;
        const point = event.changedTouches[0];
        if (!start || !point) return;
        const next = swipeDirection(point.clientX - start.x, point.clientY - start.y);
        if (next) pick(index + next);
      }}
    >
      {slide.approvedImage && <>
        <Image key={slide.slug} src={slide.approvedImage.src} alt="" fill
          priority={index === 0} sizes="100vw" className={`${styles.photo} ${index === 0 ? styles.introPhoto : ""}`}
          style={{ objectPosition: slide.approvedImage.position }} />
        <div className={styles.scrim} aria-hidden="true" />
      </>}
      <div className={`container ${styles.inner}`}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>Ella’s Aesthetics</p>
          <h1 id="home-title" aria-live={playing && !reduced ? "off" : "polite"}>{slide.name}</h1>
          <p className={styles.body}>{slide.lead}</p>
          {slide.approvedImage?.illustrative && <p className={styles.photoNote}>Illustrative photo</p>}
          <div className={styles.actions}>
            <Link href="/book" className="btn btn--light">Book Consultation</Link>
            <Link href={index === 0 ? "/services" : `/treatments/${slide.slug}`} className="btn btn--onDark">
              {index === 0 ? "Our Services" : "View Treatment"}
            </Link>
          </div>
        </div>
      </div>
      <div className={styles.controls} aria-label="Choose a treatment slide" role="group" data-hero-navigation="side">
          <button type="button" className={styles.previous} aria-label="Previous slide" onClick={() => pick(index - 1)}>‹</button>
          <div className={styles.dots}>
            {slides.map((entry, i) => <button key={entry.slug} type="button"
              aria-label={`Show slide: ${entry.name}`} aria-current={i === index ? "true" : undefined}
              onClick={() => pick(i)}><span /></button>)}
          </div>
          <button type="button" className={styles.next} aria-label="Next slide" onClick={() => pick(index + 1)}>›</button>
      </div>
    </section>
  );
}
