import type { PriceItem } from "@/types";
import styles from "./PriceTable.module.css";

interface PriceTableProps {
  items: PriceItem[];
  caption?: string;
}

export default function PriceTable({ items, caption }: PriceTableProps) {
  return (
    <div className={styles.wrap}>
      <table className={styles.table}>
        {caption && <caption className="visually-hidden">{caption}</caption>}
        <thead>
          <tr>
            <th scope="col">Treatment</th>
            <th scope="col">Regular</th>
            <th scope="col">Offer price</th>
            <th scope="col">You save</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.name}>
              <th scope="row">{i.name}</th>
              <td className={styles.regular}>
                <s>{i.regular}</s>
              </td>
              <td className={styles.offer}>{i.offer}</td>
              <td>
                <span className={styles.save}>{i.save}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
