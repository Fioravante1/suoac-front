"use client";

import { Clock, Mail } from "lucide-react";

import styles from "./forgot-password-step.module.css";

type ForgotPasswordStepProps = Readonly<{
  email: string;
  /** Falha do envio, mostrada aqui mesmo: o passo continua para quem quiser tentar de novo. */
  serverError: string | null;
}>;

/** "Redefinir pelo e-mail": para quem nao lembra a senha atual. O botao de enviar fica no rodape. */
export function ForgotPasswordStep({ email, serverError }: ForgotPasswordStepProps) {
  return (
    <div className={styles.step}>
      <p className={styles.lead}>Enviaremos um link para redefinir a senha da sua conta, sem precisar da atual.</p>

      <div className={styles.account}>
        <Mail size={18} strokeWidth={1.8} aria-hidden="true" />
        <span className={styles.email}>{email}</span>
      </div>

      <p className={styles.note}>
        <Clock size={15} strokeWidth={1.8} aria-hidden="true" />
        <span>O link vale por 1 hora e só pode ser usado uma vez. Você continua conectado até criar a nova senha.</span>
      </p>

      {serverError && (
        <div className={styles.error} role="alert">
          {serverError}
        </div>
      )}
    </div>
  );
}
