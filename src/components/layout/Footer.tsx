import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { branchList } from "@/data/branches";
import { treatmentList } from "@/data/treatments";
import { site } from "@/data/site";
import { multanSocialProfiles } from "@/data/social";
import { whatsAppLink } from "@/lib/whatsapp";
import styles from "./Footer.module.css";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer data-site-chrome className={styles.footer}>
      <div className="container">
        <div className={styles.grid}>
          <div className={styles.brand}>
            <Link href="/" aria-label="Ella's Aesthetics home" className={styles.logo}>
              <Image src="/media/ellas-logo-white.png" alt={site.name} width={192} height={46} unoptimized />
            </Link>
            <p>{site.tagline}</p>
            <p className={styles.hours}>Multan: daily · {site.hours}</p>
            <div className={styles.actions}>
              <Link href="/book" className={styles.booking}>Book consultation</Link>
              <a href={whatsAppLink()} target="_blank" rel="noopener noreferrer" className={styles.whatsapp} aria-label={`WhatsApp Ella's Aesthetics on ${site.mainPhone}`}>
                <Icon name="whatsapp" size={18} /> WhatsApp
              </a>
            </div>
            <div className={styles.follow} aria-label="Official Ella’s social media">
              <p>Follow Ella’s Multan</p>
              <div className={styles.networks}>
                {multanSocialProfiles.map(profile => <a key={profile.name} href={profile.href} target="_blank" rel="noopener noreferrer" aria-label={`Ella’s Multan on ${profile.name}`}><Icon name={profile.icon} size={19} /><span>{profile.name}</span></a>)}
              </div>
            </div>
          </div>
          <nav className={styles.col} aria-label="Footer treatments">
            <h3>Our services</h3>
            <ul>
              {treatmentList.slice(0, 6).map((t) => (
                <li key={t.slug}><Link href={`/treatments/${t.slug}`}>{t.name}</Link></li>
              ))}
              <li><Link href="/services" className={styles.strong}>All treatments</Link></li>
              <li><Link href="/teen-care">Teen skin &amp; hair care</Link></li>
            </ul>
          </nav>
          <nav className={styles.col} aria-label="Footer clinic pages">
            <h3>Explore Ella’s</h3>
            <ul>
              <li><Link href="/about">About us</Link></li>
              <li><Link href="/doctors">Our doctors</Link></li>
              <li><Link href="/locations">Locations</Link></li>
              <li><Link href="/gallery">Gallery</Link></li>
              <li><Link href="/reels">Treatment reels</Link></li>
              <li><Link href="/contact">Contact</Link></li>
              <li><Link href="/faq">Clinic FAQ</Link></li>
              <li><Link href="/testimonials">Client testimonials</Link></li>
              <li><Link href="/blog">Skin care blog</Link></li>
              <li><Link href="/site-map">Site map</Link></li>
              <li><Link href="/book">Book appointment</Link></li>
            </ul>
          </nav>
        </div>
        <section className={styles.locations} aria-labelledby="footer-locations-title">
          <h3 id="footer-locations-title">Our clinics</h3>
          <ul className={styles.branches}>
            {branchList.map(b => (
              <li key={b.slug}>
                <Link href={`/branches/${b.slug}`} className={styles.city}><Icon name="pin" size={16} /> {b.city}{b.main && " (main)"}</Link>
                <p className={styles.addr}>{b.addr}</p>
                <div className={styles.locationActions}>
                  <a href={b.tel}>{b.phone}</a>
                  <a href={b.dir} target="_blank" rel="noopener noreferrer">Get directions ↗</a>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <div className={styles.bottom}>
          <div className={styles.credits}>
            <p>© {year} {site.name}. All rights reserved.</p>
            <p>Developed by <a href="https://dawoodzafar.us/" target="_blank" rel="noopener noreferrer">Dawood Zafar</a></p>
          </div>
          <div className={styles.socials}>
            <Link href="/privacy-policy" className={styles.social}>Privacy Policy</Link>
            <Link href="/terms-and-conditions" className={styles.social}>Terms &amp; Conditions</Link>
            <a href={site.instagramUrl} target="_blank" rel="noopener noreferrer" className={styles.social}><Icon name="instagram" size={17} /> Instagram</a>
            <a href={whatsAppLink()} target="_blank" rel="noopener noreferrer" className={styles.social}><Icon name="whatsapp" size={17} /> WhatsApp</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
