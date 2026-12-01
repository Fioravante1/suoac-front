"use client";

import { type AnimationEvent, type FormEventHandler, useId } from "react";
import { type UseFormReturn, useWatch } from "react-hook-form";
import { Check, LockKeyhole } from "lucide-react";

import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, pluralize, usePasswordTruncationNotice } from "@/shared/lib";
import { PasswordFieldNext } from "@/shared/ui/password-field-next";
import { PasswordStrengthMeter } from "@/shared/ui/password-strength-meter";
import { VisuallyHidden } from "@/shared/ui/visually-hidden";

import type { PasswordChangeContext } from "../../api/password-change-context";
import { formatClockTime, formatLastAccess } from "../../lib/password-change-format";
import type { VoluntaryChangePasswordValues } from "../../model/voluntary-change-password-schema";

import styles from "./password-change-form-step.module.css";

export type ShakeField = "currentPassword" | "newPassword" | "confirmPassword";

type PasswordChangeFormStepProps = Readonly<{
  formId: string;
  form: UseFormReturn<VoluntaryChangePasswordValues>;
  email: string;
  /** `undefined` enquanto carrega ou quando a leitura falhou: o card cai no texto sem contagem. */
  context: PasswordChangeContext | undefined;
  isContextLoading: boolean;
  /** Quando o bloqueio por tentativas acaba, ou `null` fora do bloqueio. */
  lockedUntil: string | null;
  /** A senha ja mudou mas a sessao nao foi gravada: nada mais a enviar neste formulario. */
  isFrozen: boolean;
  serverError: string | null;
  shakeField: ShakeField | null;
  now: Date;
  onShakeEnd: () => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onForgotPassword: () => void;
}>;

function describeOtherSessions(context: PasswordChangeContext, now: Date): string {
  const count = context.otherActiveSessionsCount;
  const connected = `${count} ${pluralize(count, "dispositivo conectado", "dispositivos conectados")}`;

  if (!context.lastOtherSessionAt) return connected;

  return `${connected} · último acesso ${formatLastAccess(context.lastOtherSessionAt, now)}`;
}

/**
 * O primeiro passo do modal de alterar senha: senha atual, senha nova com o medidor, confirmacao e a
 * escolha de desconectar os outros dispositivos. O botao de enviar fica no rodape do modal, ligado a
 * este formulario por `form={formId}`.
 */
export function PasswordChangeFormStep({
  formId,
  form,
  email,
  context,
  isContextLoading,
  lockedUntil,
  isFrozen,
  serverError,
  shakeField,
  now,
  onShakeEnd,
  onSubmit,
  onForgotPassword,
}: PasswordChangeFormStepProps) {
  const {
    register,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = form;
  const newPassword = useWatch({ control, name: "newPassword" }) ?? "";
  const confirmPassword = useWatch({ control, name: "confirmPassword" }) ?? "";
  const revokeOtherSessions = useWatch({ control, name: "revokeOtherSessions" });
  const { truncationNotice, handlePaste } = usePasswordTruncationNotice(newPassword);

  const isLocked = lockedUntil !== null;
  const isFieldDisabled = isLocked || isFrozen;
  const revokeTitleId = useId();
  const revokeHintId = useId();
  const hasConfirmation = confirmPassword.length > 0;
  const passwordsMatch = hasConfirmation && confirmPassword === newPassword;
  const hasOtherSessions = (context?.otherActiveSessionsCount ?? 0) > 0;
  const hasContext = context !== undefined;
  // Sem outro dispositivo nao ha o que desconectar: o card fica desmarcado e sem efeito (SUC-125).
  const hasNoOtherSessions = hasContext && !hasOtherSessions;
  const isRevokeChecked = revokeOtherSessions && !hasNoOtherSessions;

  // O fim de qualquer animacao de dentro do campo (a barra do medidor, por exemplo) sobe ate aqui.
  function handleShakeEnd(event: AnimationEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) onShakeEnd();
  }

  function resolveConfirmStatus() {
    if (!hasConfirmation) return undefined;
    if (passwordsMatch) return "valid";

    return "invalid";
  }

  function shakeClass(field: ShakeField) {
    return shakeField === field ? styles.shake : undefined;
  }

  function toggleRevokeOtherSessions() {
    if (hasNoOtherSessions) return;

    setValue("revokeOtherSessions", !revokeOtherSessions, { shouldDirty: true });
  }

  return (
    <form id={formId} className={styles.form} onSubmit={onSubmit} noValidate>
      {/* Para o gerenciador de senhas saber de qual conta e a senha: fora da tela, nao `display: none`. */}
      <VisuallyHidden>
        <input
          type="email"
          name="username"
          autoComplete="username"
          value={email}
          readOnly
          tabIndex={-1}
          aria-hidden="true"
        />
      </VisuallyHidden>

      {isLocked && (
        <div className={styles.lockBanner} role="alert">
          <LockKeyhole size={18} strokeWidth={1.9} aria-hidden="true" />
          <div className={styles.lockBody}>
            <p className={styles.lockText}>
              Muitas tentativas incorretas. Tente de novo às {formatClockTime(lockedUntil)}.
            </p>
            <button type="button" className={styles.lockAction} onClick={onForgotPassword}>
              Redefinir pelo e-mail
            </button>
          </div>
        </div>
      )}

      {serverError && (
        <div className={styles.errorBanner} role="alert">
          {serverError}
        </div>
      )}

      <div className={`${styles.group} ${isFieldDisabled ? styles.locked : ""}`.trim()}>
        <div className={shakeClass("currentPassword")} onAnimationEnd={handleShakeEnd}>
          <PasswordFieldNext
            label="Senha atual"
            placeholder="••••••••"
            autoComplete="current-password"
            maxLength={PASSWORD_MAX_LENGTH}
            autoFocus
            disabled={isFieldDisabled}
            error={errors.currentPassword?.message}
            labelAction={
              <button type="button" className={styles.linkButton} onClick={onForgotPassword} disabled={isSubmitting}>
                Esqueceu a senha atual?
              </button>
            }
            {...register("currentPassword")}
          />
        </div>

        <hr className={styles.divider} />

        <div
          className={`${styles.newPassword} ${shakeClass("newPassword") ?? ""}`.trim()}
          onAnimationEnd={handleShakeEnd}
        >
          <PasswordFieldNext
            label="Nova senha"
            placeholder={`Mínimo de ${PASSWORD_MIN_LENGTH} caracteres`}
            autoComplete="new-password"
            maxLength={PASSWORD_MAX_LENGTH}
            disabled={isFieldDisabled}
            error={errors.newPassword?.message}
            notice={truncationNotice}
            onPaste={handlePaste}
            {...register("newPassword")}
          />
          <PasswordStrengthMeter value={newPassword} />
        </div>

        <div className={shakeClass("confirmPassword")} onAnimationEnd={handleShakeEnd}>
          <PasswordFieldNext
            label="Confirme a nova senha"
            placeholder="••••••••"
            autoComplete="new-password"
            maxLength={PASSWORD_MAX_LENGTH}
            disabled={isFieldDisabled}
            status={resolveConfirmStatus()}
            error={hasConfirmation ? undefined : errors.confirmPassword?.message}
            labelAction={
              hasConfirmation && (
                <span className={passwordsMatch ? styles.matchOk : styles.matchBad}>
                  {passwordsMatch && <Check size={12} strokeWidth={3} aria-hidden="true" />}
                  {passwordsMatch ? "As senhas coincidem" : "As senhas não coincidem"}
                </span>
              )
            }
            {...register("confirmPassword")}
          />
        </div>
      </div>

      <button
        type="button"
        role="checkbox"
        aria-checked={isRevokeChecked}
        aria-disabled={hasNoOtherSessions || undefined}
        aria-labelledby={revokeTitleId}
        aria-describedby={revokeHintId}
        className={styles.revokeCard}
        onClick={toggleRevokeOtherSessions}
        disabled={isSubmitting || isFrozen}
      >
        <span className={styles.revokeBox} aria-hidden="true">
          {isRevokeChecked && <Check size={14} strokeWidth={3.5} />}
        </span>
        <span className={styles.revokeText}>
          <span id={revokeTitleId} className={styles.revokeTitle}>
            Desconectar os outros dispositivos
          </span>
          <span id={revokeHintId} className={styles.revokeHint}>
            {isContextLoading && "Verificando onde você está conectado…"}
            {!isContextLoading && !hasContext && "Encerra a sessão em todos os outros dispositivos onde você entrou."}
            {hasNoOtherSessions && "Você não está conectado em nenhum outro dispositivo."}
            {hasContext && hasOtherSessions && describeOtherSessions(context, now)}
          </span>
        </span>
      </button>
    </form>
  );
}
