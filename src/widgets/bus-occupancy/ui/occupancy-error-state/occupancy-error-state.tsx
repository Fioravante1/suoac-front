import { CircleAlert } from "lucide-react";

import { OccupancyAction } from "../occupancy-action";

import styles from "./occupancy-error-state.module.css";

type OccupancyErrorStateProps = Readonly<{
  title: string;
  onRetry: () => void;
}>;

/** Falha contida no bloco: o resto da página segue de pé, e dá para tentar de novo aqui mesmo. */
export function OccupancyErrorState({ title, onRetry }: OccupancyErrorStateProps) {
  return (
    <div className={styles.error} role="alert">
      <CircleAlert size={24} strokeWidth={1.8} aria-hidden="true" className={styles.icon} />
      <p className={styles.title}>{title}</p>
      <p className={styles.description}>Verifique sua conexão e tente novamente.</p>
      <OccupancyAction label="Tentar novamente" onClick={onRetry} />
    </div>
  );
}
