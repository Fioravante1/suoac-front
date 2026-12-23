import { Skeleton } from "@/shared/ui/skeleton";

import styles from "./boarding-skeleton.module.css";

const LIST_ROWS = 9;

/** O lugar da planta e da lista enquanto os passageiros do ônibus não chegam. */
export function BoardingSkeleton() {
  return (
    <div className={styles.skeleton} role="status" aria-label="Carregando os passageiros do ônibus">
      <Skeleton className={styles.bus} />
      <div className={styles.list}>
        {Array.from({ length: LIST_ROWS }, (_, index) => (
          <Skeleton key={index} className={styles.row} />
        ))}
      </div>
    </div>
  );
}
