import Image from "next/image";
import Link from "next/link";
import HeroBackground from "./HeroBackground";
import styles from "./Hero.module.css";

export default function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="home-title">
      <Image
        src="/media/carbon-laser-hands.jpg"
        alt="A gloved clinician holds a laser handpiece above hands prepared for treatment."
        fill
        priority
        sizes="100vw"
        className={styles.photo}
      />
      <HeroBackground />
      <div className={styles.scrim} aria-hidden="true" />
      <div className={`container ${styles.inner}`}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>Ella’s Aesthetics</p>
          <h1 id="home-title">Aesthetic care, close to home.</h1>
          <p className={styles.body}>Explore laser, facials and skin treatments in Multan, Karachi and Bahawalpur.</p>
          <div className={styles.actions}>
            <Link href="/book" className="btn btn--light">Book an appointment</Link>
            <Link href="/services" className="btn btn--onDark">Explore treatments</Link>
          </div>
          <Link href="/reels#carbon-laser-hands" className={styles.reelLink}>Watch the Carbon Laser reel</Link>
        </div>
      </div>
    </section>
  );
}
