import type { TreatmentOption } from "@/types";
import Icon from "@/components/ui/Icon";
import styles from "./TreatmentOptions.module.css";

export default function TreatmentOptions({ items }: { items: TreatmentOption[] }) {
  return <ul className={styles.options} aria-label="Treatment options">
    {items.map(({name}) => <li key={name}><span aria-hidden="true"><Icon name="check" size={16} /></span>{name}</li>)}
  </ul>;
}
