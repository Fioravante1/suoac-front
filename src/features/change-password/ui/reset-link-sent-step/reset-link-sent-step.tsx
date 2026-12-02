"use client";

import { MailCheck } from "lucide-react";

import { formatCountdown } from "../../lib/password-change-format";
import { useCountdown } from "../../lib/use-countdown";

import styles from "./reset-link-sent-step.module.css";

const RESEND_WAIT_SECONDS = 60;

type ResetLinkSentStepProps = Readonly<{
  email: string;
  isResending: boolean;
  /** Falha do reenvio; o primeiro envio ja deu certo para a tela estar aqui. */
  serverError: string | null;
  /** Pede o link de novo e diz se deu certo, para a contagem recomecar so nesse caso. */
  onResend: () => Promise<boolean>;
}>;

/** "Confira seu e-mail": o link foi enviado, e o reenvio so abre depois de 60 segundos. */
export function ResetLinkSentStep({ email, isResending, serverError, onResend }: ResetLinkSentStepProps) {
  const { secondsLeft, restart } = useCountdown(RESEND_WAIT_SECONDS);
  const canResend = secondsLeft === 0;

  async function handleResend() {
    const sent = await onResend();

    if (sent) restart();
  }

  return (
    <div className={styles.step}>
      <span className={styles.icon} aria-hidden="true">
        <MailCheck size={30} strokeWidth={1.8} />
      </span>

      <div className={styles.text} role="status">
        <p className={styles.title}>Enviamos o link para</p>
        <p className={styles.email}>{email}</p>
        <p className={styles.hint}>Abra a mensagem e siga o link para criar a nova senha. Veja também o spam.</p>
      </div>

      {serverError && (
        <div className={styles.error} role="alert">
          {serverError}
        </div>
      )}

      {!canResend && <p className={styles.countdown}>Reenviar em {formatCountdown(secondsLeft)}</p>}
      {canResend && (
        <button type="button" className={styles.resend} onClick={handleResend} disabled={isResending}>
          Reenviar link
        </button>
      )}
    </div>
  );
}
