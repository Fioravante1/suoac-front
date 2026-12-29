import { CircleAlert } from "lucide-react";

import { PanelAction } from "../panel-action";

import styles from "./panel-error-state.module.css";

type PanelErrorStateProps = Readonly<{
  title: string;
  onRetry: () => void;
}>;

/** Falha contida no bloco: o resto da página segue de pé, e dá para tentar de novo aqui mesmo. */
export function PanelErrorState({ title, onRetry }: PanelErrorStateProps) {
  return (
    <div className={styles.error} role="alert">
      <CircleAlert size={24} strokeWidth={1.8} aria-hidden="true" className={styles.icon} />
      <p className={styles.title}>{title}</p>
      <p className={styles.description}>Verifique sua conexão e tente novamente.</p>
      <PanelAction label="Tentar novamente" onClick={onRetry} />
    </div>
  );
}
