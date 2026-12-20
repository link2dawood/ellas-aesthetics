import Icon from "@/components/ui/Icon";
import { whatsAppLink } from "@/lib/whatsapp";
import { site } from "@/data/site";
import styles from "./FloatingWhatsApp.module.css";

export default function FloatingWhatsApp() {
  return (
    <a
      data-site-chrome
      href={whatsAppLink(
        `Assalam o Alaikum, I'd like to ask about treatments at ${site.name}.`,
      )}
      className={styles.float}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`WhatsApp ${site.name} on ${site.mainPhone}`}
    >
      <Icon name="whatsapp" size={24} />
      <span>WhatsApp</span>
    </a>
  );
}
