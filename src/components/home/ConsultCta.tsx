import Icon from "@/components/ui/Icon";
import { branchList } from "@/data/branches";
import { site } from "@/data/site";
import { whatsAppLink } from "@/lib/whatsapp";
import styles from "./ConsultCta.module.css";

export default function ConsultCta() {
  return (
    <section className="section section--dark">
      <div className={`container ${styles.inner}`}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>Book a consultation</p>
          <h2>Not sure which treatment is right for you?</h2>
          <p className={styles.body}>
            Talk to our team. We&apos;ll suggest a plan after a consultation at
            your nearest branch.
          </p>
        </div>

        <div className={styles.actions}>
          <a
            href={whatsAppLink(
              `Assalam o Alaikum, I'd like to book a consultation at ${site.name}.`,
            )}
            className="btn btn--whatsapp"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="whatsapp" size={18} /> WhatsApp us
          </a>
          {branchList.map((b) => (
            <a key={b.slug} href={b.tel} className="btn btn--onDark">
              <Icon name="phone" size={16} /> Call {b.city}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
