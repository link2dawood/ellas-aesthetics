import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import styles from "./Hero.module.css";

export default function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="home-title">
      <div className={`container ${styles.inner}`}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>Ella’s Aesthetics</p>
          <h1 id="home-title">Aesthetic care, close to home.</h1>
          <p className={styles.body}>Explore laser, facials and skin treatments in Multan, Karachi and Bahawalpur.</p>
          <div className={styles.actions}>
            <Link href="/book" className="btn btn--light">Book an appointment</Link>
            <Link href="/services" className="btn btn--onDark">Explore treatments</Link>
          </div>
        </div>

        <Link href="/gallery#carbon-laser-hands" className={styles.feature}>
          <Image
            src="/media/carbon-laser-hands.jpg"
            alt="A gloved clinician holds a laser handpiece above hands prepared for treatment."
            width={540}
            height={696}
            priority
            sizes="(max-width: 720px) 84vw, (max-width: 1100px) 40vw, 350px"
            className={styles.photo}
          />
          <span className={styles.caption}>
            <span className={styles.play} aria-hidden="true"><Icon name="play" size={18} /></span>
            <span><strong>Carbon laser for hands</strong><small>Watch the clinic demonstration</small></span>
          </span>
        </Link>
      </div>
    </section>
  );
}
