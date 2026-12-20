import type { TreatmentOption } from "@/types";
import styles from "./TreatmentOptions.module.css";

export default function TreatmentOptions({ items }: { items: TreatmentOption[] }) {
  return <ul className={styles.options} aria-label="Treatment options">
    {items.map(({name}) => <li key={name}>{name}</li>)}
  </ul>;
}
