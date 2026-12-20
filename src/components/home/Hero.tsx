"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { heroSlides } from "@/data/site";
import styles from "./Hero.module.css";

export default function Hero() {
  const [index, setIndex] = useState(0);
  const count = heroSlides.length;
  const go = (n: number) => setIndex((n + count) % count);
  const slide = heroSlides[index]!;

  return (
    <section className={styles.hero} aria-roledescription="carousel">
      {heroSlides.map((s, i) => (
        <Image
          key={s.image}
          src={s.image}
          alt={s.alt}
          fill
          priority={i === 0}
          sizes="100vw"
          className={styles.bg}
          data-active={i === index}
        />
      ))}

      <div className={styles.scrim} />

      <div className={`container ${styles.inner}`}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>{slide.eyebrow}</p>
          <h1>{slide.title}</h1>
          <p className={styles.body}>{slide.body}</p>
          <div className={styles.actions}>
            <Link href={slide.primary.href} className="btn btn--light">
              {slide.primary.label}
            </Link>
            <Link href={slide.secondary.href} className="btn btn--onDark">
              {slide.secondary.label}
            </Link>
          </div>
        </div>

        <div className={styles.controls}>
          <button
            type="button"
            className={styles.arrow}
            onClick={() => go(index - 1)}
            aria-label="Previous slide"
          >
            <Icon name="chevron" size={20} className={styles.rotLeft} />
          </button>

          <div className={styles.dots} role="tablist" aria-label="Slides">
            {heroSlides.map((s, i) => (
              <button
                key={s.image}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Slide ${i + 1}: ${s.eyebrow}`}
                className={styles.dot}
                data-active={i === index}
                onClick={() => go(i)}
              />
            ))}
          </div>

          <button
            type="button"
            className={styles.arrow}
            onClick={() => go(index + 1)}
            aria-label="Next slide"
          >
            <Icon name="chevron" size={20} className={styles.rotRight} />
          </button>
        </div>
      </div>
    </section>
  );
}
