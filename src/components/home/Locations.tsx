import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { branchList } from "@/data/branches";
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
                    alt={`${site.name} ${b.city} reception`}
                    fill
                    sizes="(max-width: 960px) 100vw, 33vw"
                    className={styles.img}
                  />
              </div>
              )}

              <div className={styles.bodyWrap}>
                <Image src={`/media/branch-${b.slug}.svg`} alt="" width={160} height={46} />
                <h3>
                  {b.city}
                  {b.main && <span className={styles.badge}>Main branch</span>}
                </h3>

                <ul className={styles.facts}>
                  <li><Icon name="pin" size={16} /> {b.addr}</li>
                  <li><Icon name="clock" size={16} /> {site.hoursShort}</li>
                  <li>
                    <Icon name="phone" size={16} />
                    <a href={b.tel}>{b.phone}</a>
                  </li>
                  <li className={styles.rating}>
                    <Icon name="star" size={16} /> {b.rating}
                  </li>
                  <li>
                    <Icon name="whatsapp" size={16} />
                    <a
                      href={whatsAppLink()}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      WhatsApp booking
                    </a>
                  </li>
                  <li>
                    <Icon name="instagram" size={16} />
                    <a href={b.igUrl} target="_blank" rel="noopener noreferrer">
                      @{b.ig}
                    </a>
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
                  <Link href={`/branches/${b.slug}`} className="btn btn--ghost">
                    Branch page
                  </Link>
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
