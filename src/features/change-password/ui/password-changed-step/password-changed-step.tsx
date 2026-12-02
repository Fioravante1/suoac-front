"use client";

import { MailCheck, ShieldCheck } from "lucide-react";

import { pluralize } from "@/shared/lib";

import { formatChangedAt } from "../../lib/password-change-format";

import styles from "./password-changed-step.module.css";

export interface PasswordChangeOutcome {
  /** Se a pessoa pediu para desconectar os outros dispositivos (ou nao havia nenhum para manter). */
  requestedRevoke: boolean;
  revokedSessionsCount: number;
  changedAt: string;
}

type PasswordChangedStepProps = Readonly<{
  email: string;
  outcome: PasswordChangeOutcome;
  now: Date;
}>;

function describeOtherDevices({ requestedRevoke, revokedSessionsCount }: PasswordChangeOutcome): string {
  if (!requestedRevoke) return "Mantidos conectados";
  if (revokedSessionsCount === 0) return "Nenhum outro estava conectado";

  return `${revokedSessionsCount} ${pluralize(revokedSessionsCount, "desconectado", "desconectados")}`;
}

/** "Senha alterada": resumo do que mudou e o aviso do e-mail de seguranca. */
export function PasswordChangedStep({ email, outcome, now }: PasswordChangedStepProps) {
  return (
    <div className={styles.step} role="status">
      <span className={styles.icon} aria-hidden="true">
        <ShieldCheck size={30} strokeWidth={1.8} />
      </span>

      <div className={styles.text}>
        <p className={styles.title}>Sua senha foi alterada</p>
        <p className={styles.hint}>Use a nova senha na próxima vez que entrar.</p>
      </div>

      <dl className={styles.summary}>
        <div className={styles.row}>
          <dt>Conta</dt>
          <dd>{email}</dd>
        </div>
        <div className={styles.row}>
          <dt>Outros dispositivos</dt>
          <dd>{describeOtherDevices(outcome)}</dd>
        </div>
        <div className={styles.row}>
          <dt>Alterada em</dt>
          <dd>{formatChangedAt(outcome.changedAt, now)}</dd>
        </div>
      </dl>

      <p className={styles.notice}>
        <MailCheck size={16} strokeWidth={1.8} aria-hidden="true" />
        <span>Enviamos um e-mail de segurança para avisar desta alteração.</span>
      </p>
    </div>
  );
}
