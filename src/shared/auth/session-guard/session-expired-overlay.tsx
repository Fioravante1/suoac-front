import { Spinner } from "@/shared/ui/spinner";

import type { SessionRedirectReason } from "../session-redirect";

import styles from "./session-expired-overlay.module.css";

const MESSAGES: Record<SessionRedirectReason, { title: string; subtitle: string }> = {
  expired: { title: "Sua sessão expirou", subtitle: "Redirecionando para o login…" },
  "account-switched": { title: "Outra conta entrou neste navegador", subtitle: "Recarregando a página…" },
  "signed-out": { title: "Você saiu da sua conta em outra aba", subtitle: "Redirecionando para o login…" },
};

/**
 * Feedback de tela cheia exibido entre o fim da sessão desta tela e o
 * carregamento da próxima página (hard navigation). Cobre a UI privada que,
 * nesse intervalo, estaria renderizada sem sessão.
 */
export function SessionExpiredOverlay({ reason = "expired" }: { reason?: SessionRedirectReason }) {
  const { title, subtitle } = MESSAGES[reason];

  return (
    <div className={styles.overlay} role="alert" aria-live="assertive">
      <Spinner size="large" />
      <p className={styles.title}>{title}</p>
      <p className={styles.subtitle}>{subtitle}</p>
    </div>
  );
}
