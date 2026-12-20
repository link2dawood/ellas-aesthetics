import Image from "next/image";
import styles from "./PageHero.module.css";

interface PageHeroProps {
  eyebrow: string;
  title: string;
  lead?: string;
  image?: string;
  imageAlt?: string;
  /** CSS object-position for the image crop. */
  position?: string;
  children?: React.ReactNode;
}

export default function PageHero({
  eyebrow,
  title,
  lead,
  image,
  imageAlt = "",
  position = "center",
  children,
}: PageHeroProps) {
  return (
    <section className={styles.hero} data-has-image={Boolean(image)}>
      {image && (
        <>
          <Image
            src={image}
            alt={imageAlt}
            fill
            priority
            sizes="100vw"
            className={styles.bg}
            style={{ objectPosition: position }}
          />
          <div className={styles.scrim} />
        </>
      )}

      <div className={`container ${styles.inner}`}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1>{title}</h1>
        {lead && <p className={styles.lead}>{lead}</p>}
        {children && <div className={styles.extra}>{children}</div>}
      </div>
    </section>
  );
}
