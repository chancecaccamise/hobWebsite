import { houseFacts, houseRules } from "@/config/packages";
import styles from "./HouseRules.module.css";

const lists = { space: { title: "The space", items: houseFacts }, rules: { title: "The rules", items: houseRules } };

/** What the house offers and asks of people who book it. */
export function HouseList({ list }: { list: keyof typeof lists }) {
  const { title, items } = lists[list];
  return (
    <div>
      <h3 className={styles.title}>{title}</h3>
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export function HouseRules() {
  return (
    <div className={styles.columns}>
      <HouseList list="space" />
      <HouseList list="rules" />
    </div>
  );
}
