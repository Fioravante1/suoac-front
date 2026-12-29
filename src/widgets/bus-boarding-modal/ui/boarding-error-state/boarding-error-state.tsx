import { CircleAlert } from "lucide-react";

import { BoardingAction } from "../boarding-action";

import styles from "./boarding-error-state.module.css";

type BoardingErrorStateProps = Readonly<{ onRetry: () => void; onClose: () => void }>;

/** O embarque não carregou: dá para tentar de novo ou voltar, sem perder a página de trás. */
export function BoardingErrorState({ onRetry, onClose }: BoardingErrorStateProps) {
  return (
    <div className={styles.error} role="alert">
      <CircleAlert size={28} strokeWidth={1.8} aria-hidden="true" className={styles.icon} />
      <p className={styles.title}>Não foi possível carregar este ônibus</p>
      <p className={styles.description}>Verifique sua conexão e tente novamente.</p>
      <div className={styles.actions}>
        <BoardingAction label="Voltar ao painel" onClick={onClose} />
        <BoardingAction label="Tentar novamente" variant="primary" onClick={onRetry} />
      </div>
    </div>
  );
}
