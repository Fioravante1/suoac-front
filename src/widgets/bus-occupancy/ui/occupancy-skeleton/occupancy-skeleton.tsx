import { Skeleton } from "@/shared/ui/skeleton";

import styles from "./occupancy-skeleton.module.css";

/** O formato do bloco enquanto a ocupação carrega: dias, plantas e resumo. */
export function OccupancySkeleton() {
  return (
    <div className={styles.skeleton} role="status" aria-label="Carregando a ocupação dos ônibus">
      <Skeleton className={styles.days} />
      <div className={styles.content}>
        <Skeleton className={styles.stage} />
        <div className={styles.summary}>
          <Skeleton width="45%" height="2.5rem" />
          <Skeleton width="70%" height="1rem" />
          <Skeleton width="100%" height="0.5rem" />
        </div>
      </div>
    </div>
  );
}
