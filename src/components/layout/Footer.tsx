import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { branchList } from "@/data/branches";
import { treatmentList } from "@/data/treatments";
import { site } from "@/data/site";
import styles from "./Footer.module.css";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer data-site-chrome className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div className={styles.brand}>
          <Image src="/media/ellas-aesthetics-logo-white.svg" alt={site.name} width={160} height={40} />
          <p>{site.tagline}</p>
          <ul className={styles.branchLinks}>
            {branchList.map((b) => (
              <li key={b.slug}>
                <Link href={`/branches/${b.slug}`}>
                  <Icon name="pin" size={14} /> {b.city}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.col}>
          <h3>Our services</h3>
          <ul>
            {treatmentList.slice(0, 6).map((t) => (
              <li key={t.slug}>
                <Link href={`/treatments/${t.slug}`}>{t.name}</Link>
              </li>
            ))}
            <li>
              <Link href="/services" className={styles.strong}>
                All treatments
              </Link>
            </li>
          </ul>
        </div>

        <div className={styles.col}>
          <h3>Clinic</h3>
          <ul>
            <li><Link href="/about">About us</Link></li>
            <li><Link href="/locations">Locations</Link></li>
            <li><Link href="/gallery">Gallery</Link></li>
            <li><Link href="/contact">Contact</Link></li>
            <li><Link href="/book">Book appointment</Link></li>
          </ul>
        </div>

        <div className={styles.col}>
          <h3>Contact</h3>
          <ul className={styles.contact}>
            {branchList.map((b) => (
              <li key={b.slug}>
                <span className={styles.city}>
                  {b.city}
                  {b.main && " (main)"}:
                </span>
                <span className={styles.addr}>{b.addr}</span>
                <a href={b.tel}>{b.phone}</a>
              </li>
            ))}
            <li className={styles.hours}>Open {site.hours}</li>
          </ul>
        </div>
      </div>

      <div className={`container ${styles.bottom}`}>
        <p>
          © {year} {site.name}. All rights reserved.
        </p>
        <a
          href={site.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.social}
        >
          <Icon name="instagram" size={16} /> @{site.instagram}
        </a>
      </div>
    </footer>
  );
}
