import { treatmentFaqs } from "@/data/site";
import styles from "./Faq.module.css";

export default function Faq() {
  return (
    <div className={styles.list}>
      {treatmentFaqs.map((f) => (
        <details key={f.q} className={styles.item}>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}
