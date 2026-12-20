import { treatmentSteps } from "@/data/site";
import styles from "./ProcessSteps.module.css";

export default function ProcessSteps() {
  return (
    <ol className={styles.steps}>
      {treatmentSteps.map((s) => (
        <li key={s.title} className={styles.step}>
          <h3>{s.title}</h3>
          <p>{s.body}</p>
        </li>
      ))}
    </ol>
  );
}
