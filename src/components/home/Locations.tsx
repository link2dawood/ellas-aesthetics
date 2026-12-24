import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { branchList } from "@/data/branches";
import { localTreatmentContent, localTreatmentRoutes } from "@/data/local-treatments";
import { site } from "@/data/site";
import { whatsAppLink } from "@/lib/whatsapp";
import styles from "./Locations.module.css";

export default function Locations({ showAllLink = false }: { showAllLink?: boolean }) {
  return (
    <section className="section" id="locations">
      <div className="container">
        <div className="section-head">
          <p className="eyebrow">Our locations</p>
          <h2>Visit us in Multan, Karachi or Bahawalpur</h2>
        </div>

        <ul className={styles.grid}>
          {branchList.map((b) => (
            <li key={b.slug} className={styles.card}>
              {b.photo && (
              <div className={styles.photo}>
                  <Image
                    src={b.photo}
                    alt={b.photoAlt ?? `${site.name} ${b.photoCity ?? b.city} reception`}
                    style={{ objectPosition: b.photoPosition ?? "center" }}
                    fill
                    sizes="(max-width: 960px) 100vw, 33vw"
                    className={styles.img}
                  />
              </div>
              )}

              <div className={styles.bodyWrap}>
                {b.photoCity && <small>Photo: {b.photoCity} clinic</small>}
                <h3>
                  {b.city}
                  {b.main && <span className={styles.badge}>Main branch</span>}
                </h3>

                <ul className={styles.facts}>
                  <li><Icon name="pin" size={16} /> {b.addr}</li>
                  <li><Icon name="clock" size={16} /> {b.slug === "multan" ? site.hoursShort : "Confirm hours by phone"}</li>
                  <li>
                    <Icon name="phone" size={16} />
                    <a href={b.tel}>{b.phone}</a>
                  </li>
                  <li className={styles.rating}>
                    <Icon name="star" size={16} /> <a href={b.map} target="_blank" rel="noopener noreferrer">Read Google reviews</a>
                  </li>
                  <li><Icon name="grid" size={16} /> Plus code {b.plus}</li>
                </ul>

                <div className={styles.actions}>
                  <a
                    href={b.dir}
                    className="btn btn--primary"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Get directions
                  </a>
                  <Link href={`/branches/${b.slug}#book`} className="btn btn--ghost">
                    Book Consultation
                  </Link>
                  <a href={b.igUrl} className="btn btn--ghost" target="_blank" rel="noopener noreferrer">
                    <Icon name="instagram" size={16} /> Instagram
                  </a>
                  <a href={whatsAppLink(`Hi, I’d like to ask about Ella’s Aesthetics ${b.city}.`)} className="btn btn--whatsapp" target="_blank" rel="noopener noreferrer">
                    <Icon name="whatsapp" size={16} /> WhatsApp
                  </a>
                  <Link href={`/branches/${b.slug}`} className={styles.branchLink}>View {b.city} clinic</Link>
                </div>
                <div className={styles.guides}>
                  <h4>Explore treatments in {b.city}</h4>
                  <ul>{localTreatmentRoutes.filter(route => route.city === b.slug).map(route => (
                    <li key={route.path}><Link href={route.path}>{localTreatmentContent[route.slug].name} in {b.city} <span aria-hidden="true">↗</span></Link></li>
                  ))}</ul>
                </div>
              </div>
            </li>
          ))}
        </ul>
        {showAllLink && <p className={styles.allLink}><Link href="/locations" className="btn btn--ghost">Explore all clinic locations</Link></p>}
      </div>
    </section>
  );
}
