"use client";

import { type FormEvent, type RefObject, useEffect, useId, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronLeft, Lock, ShieldCheck } from "lucide-react";

import { useQuery } from "@/shared/api";
import { useAuth } from "@/shared/auth";
import { formatInstantDate, isPasswordCompliant, useServerError } from "@/shared/lib";
import { Button } from "@/shared/ui/button";
import { ModalNext } from "@/shared/ui/modal-next";
import { Spinner } from "@/shared/ui/spinner";
import { useToast } from "@/shared/ui/toast";

import { passwordChangeContextOptions } from "../../api/password-change-context";
import { requestAccountPasswordResetAction } from "../../api/request-account-password-reset-action";
import { voluntaryChangePasswordAction } from "../../api/voluntary-change-password-action";
import { describeWrongCurrentPassword } from "../../lib/password-change-format";
import { createPasswordLock, isPasswordLockExpired, useActiveLock, type PasswordLock } from "../../lib/use-active-lock";
import {
  voluntaryChangePasswordSchema,
  type VoluntaryChangePasswordValues,
} from "../../model/voluntary-change-password-schema";
import { ForgotPasswordStep } from "../forgot-password-step";
import { PasswordChangeFormStep, type ShakeField } from "../password-change-form-step";
import { PasswordChangedStep, type PasswordChangeOutcome } from "../password-changed-step";
import { ResetLinkSentStep } from "../reset-link-sent-step";

import styles from "./change-password-dialog.module.css";

type Step = "form" | "forgot" | "sent" | "done";

/** A etapa e, na final, o resultado da troca: `done` nao existe sem `outcome`. */
type Stage =
  | { step: "form" }
  | { step: "forgot" }
  | { step: "sent" }
  | { step: "done"; outcome: PasswordChangeOutcome };

const STEP_TITLES: Record<Step, string> = {
  form: "Alterar senha",
  forgot: "Redefinir pelo e-mail",
  sent: "Confira seu e-mail",
  done: "Senha alterada",
};

/** Ordem dos campos na tela: o primeiro com erro e o que ganha o foco e o balanco. */
const FIELD_ORDER: readonly ShakeField[] = ["currentPassword", "newPassword", "confirmPassword"];

const CHANGE_ERROR_FALLBACK = "Não foi possível alterar a senha. Tente novamente.";
const RESET_ERROR_FALLBACK = "Não foi possível enviar o link agora. Tente novamente.";

type ChangePasswordDialogProps = Readonly<{
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
}>;

/**
 * O conteudo do modal de alterar senha, com a maquina de etapas (`form`, `forgot`, `sent`, `done`).
 * Quem o monta so o faz com o modal aberto, e e isso que descarta as senhas ao fechar.
 */
export function ChangePasswordDialog({ onClose, returnFocusRef }: ChangePasswordDialogProps) {
  const { user } = useAuth();
  const toast = useToast();
  const formId = useId();
  const [now] = useState(() => new Date());
  const [stage, setStage] = useState<Stage>({ step: "form" });
  const { step } = stage;
  // Cada resposta de bloqueio e um objeto novo, mesmo com o mesmo prazo: ver `useActiveLock`.
  const [lockFromServer, setLockFromServer] = useState<PasswordLock | null>(null);
  const [shakeField, setShakeField] = useState<ShakeField | null>(null);
  const [isSendingLink, setIsSendingLink] = useState(false);
  // A senha ja mudou mas a sessao nova nao foi gravada (a mensagem no topo pede para entrar de novo).
  const [isSessionLost, setIsSessionLost] = useState(false);
  const stepRegionRef = useRef<HTMLDivElement>(null);
  const previousStepRef = useRef<Step>("form");
  const changeError = useServerError();
  const resetError = useServerError();

  const context = useQuery({ ...passwordChangeContextOptions(user?.id ?? ""), throwOnError: false });

  const form = useForm<VoluntaryChangePasswordValues>({
    resolver: zodResolver(voluntaryChangePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "", revokeOtherSessions: true },
  });
  const {
    control,
    setError,
    resetField,
    setFocus,
    formState: { isSubmitting },
  } = form;
  const currentPassword = useWatch({ control, name: "currentPassword" }) ?? "";
  const newPassword = useWatch({ control, name: "newPassword" }) ?? "";
  const confirmPassword = useWatch({ control, name: "confirmPassword" }) ?? "";

  const contextLockedUntil = context.data?.lockedUntil ?? null;
  const lockFromContext = useMemo(
    () => (contextLockedUntil === null ? null : createPasswordLock(contextLockedUntil, undefined)),
    [contextLockedUntil],
  );
  const lockedUntil = useActiveLock(lockFromServer ?? lockFromContext);

  // A cada troca de etapa o foco vai para a nova: o leitor de tela anuncia o titulo, e quem usa o
  // teclado nao fica num botao que acabou de sumir. A primeira etapa fica com o `autoFocus` do campo.
  useEffect(() => {
    if (previousStepRef.current === step) return;

    previousStepRef.current = step;
    stepRegionRef.current?.focus();
  }, [step]);

  if (!user) return null;

  const hasNoOtherSessions = context.data?.otherActiveSessionsCount === 0;
  const isLocked = lockedUntil !== null;
  const isComplete =
    currentPassword.length > 0 &&
    isPasswordCompliant(newPassword) &&
    confirmPassword === newPassword &&
    newPassword !== currentPassword;
  const isFormStep = step === "form";
  const isForgotStep = step === "forgot";
  const isSentStep = step === "sent";
  const isDoneStep = step === "done";
  const lastChange = context.data?.passwordChangedAt;
  // Depois da troca a data antiga seria mentira: o resumo da etapa final ja diz "Alterada em Hoje".
  const showLastChange = Boolean(lastChange) && !isDoneStep;
  const subtitle = showLastChange
    ? `${user.email} · Última alteração em ${formatInstantDate(lastChange ?? "")}`
    : user.email;

  function handleClose() {
    if (isSubmitting || isSendingLink) return;

    onClose();
  }

  function goBackToForm() {
    resetError.clearServerError();
    setStage({ step: "form" });
  }

  function goToForgot() {
    resetError.clearServerError();
    setStage({ step: "forgot" });
  }

  function shakeFirstInvalid(errors: Partial<Record<ShakeField, unknown>>) {
    setShakeField(FIELD_ORDER.find((field) => errors[field]) ?? null);
  }

  const submit = form.handleSubmit(async (values) => {
    changeError.clearServerError();

    // Sem outro dispositivo o card fica desmarcado e desabilitado: o que vai e `false`, nao o padrao.
    const revokeOtherSessions = values.revokeOtherSessions && !hasNoOtherSessions;
    const result = await voluntaryChangePasswordAction({ ...values, revokeOtherSessions });

    if (result.ok) {
      setStage({
        step: "done",
        outcome: {
          requestedRevoke: revokeOtherSessions || hasNoOtherSessions,
          revokedSessionsCount: result.revokedSessionsCount,
          changedAt: result.changedAt,
        },
      });
      toast.success("Senha alterada");
      return;
    }

    if (result.passwordChanged) {
      setIsSessionLost(true);
      changeError.showServerError(result.error, CHANGE_ERROR_FALLBACK);
      return;
    }

    if (result.lockedUntil) {
      const lock = createPasswordLock(result.lockedUntil, result.retryAfterSeconds);

      resetField("currentPassword");
      setLockFromServer(lock);

      // Prazo ja vencido no relogio do aparelho e sem `retryAfterSeconds`: a faixa nao apareceria,
      // e o aviso da API nao pode se perder.
      if (isPasswordLockExpired(lock)) changeError.showServerError(result.error, CHANGE_ERROR_FALLBACK);
      return;
    }

    if (result.field === "currentPassword") {
      // Errou: limpa o campo e devolve o foco a ele, com a contagem de tentativas que restam.
      resetField("currentPassword");
      setError("currentPassword", { type: "server", message: describeWrongCurrentPassword(result.remainingAttempts) });
      setShakeField("currentPassword");
      setFocus("currentPassword");
      return;
    }

    if (result.field) {
      setError(result.field, { type: "server", message: result.error });
      setShakeField(result.field);
      setFocus(result.field);
      return;
    }

    changeError.showServerError(result.error, CHANGE_ERROR_FALLBACK);
  }, shakeFirstInvalid);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Enter com um envio em curso: o segundo `POST` gastaria uma tentativa com a senha ja trocada.
    if (isSubmitting) {
      event.preventDefault();
      return;
    }

    void submit(event);
  }

  /** Pede o link para o e-mail da conta e diz se deu certo, para a tela decidir o que fazer em seguida. */
  async function sendResetLink(): Promise<boolean> {
    resetError.clearServerError();
    setIsSendingLink(true);

    const result = await requestAccountPasswordResetAction();

    setIsSendingLink(false);

    if (result.status === "error") {
      resetError.showServerError(result.message, RESET_ERROR_FALLBACK);
      return false;
    }

    return true;
  }

  async function handleSendLink() {
    if (await sendResetLink()) setStage({ step: "sent" });
  }

  async function handleResendLink(): Promise<boolean> {
    const sent = await sendResetLink();

    if (sent) toast.success("Link reenviado");

    return sent;
  }

  return (
    <ModalNext
      open
      onClose={handleClose}
      title={STEP_TITLES[step]}
      subtitle={subtitle}
      icon={<Lock size={22} strokeWidth={1.9} />}
      variant="wide"
      className={styles.modal}
      returnFocusRef={returnFocusRef}
      footer={
        <div className={styles.footer}>
          {isFormStep && (
            <>
              <span className={styles.stayConnected}>
                <ShieldCheck size={15} strokeWidth={1.8} aria-hidden="true" />
                Você continua conectado aqui
              </span>
              <Button variant="secondary" onClick={handleClose} disabled={isSubmitting}>
                Cancelar
              </Button>
              <Button
                type="submit"
                form={formId}
                className={isComplete || isLocked || isSessionLost ? undefined : styles.incomplete}
                disabled={isLocked || isSessionLost || isSubmitting}
                aria-busy={isSubmitting}
              >
                {isSubmitting && <Spinner size="small" />}
                {isSubmitting ? "Salvando…" : "Alterar senha"}
              </Button>
            </>
          )}

          {isForgotStep && (
            <>
              <Button variant="ghost" onClick={goBackToForm} disabled={isSendingLink} className={styles.back}>
                <ChevronLeft size={18} aria-hidden="true" />
                Voltar
              </Button>
              <Button onClick={handleSendLink} disabled={isSendingLink} aria-busy={isSendingLink}>
                {isSendingLink && <Spinner size="small" />}
                {isSendingLink ? "Enviando…" : "Enviar link"}
              </Button>
            </>
          )}

          {(isSentStep || isDoneStep) && <Button onClick={onClose}>Concluir</Button>}
        </div>
      }
    >
      {/* Alvo do foco a cada etapa; o nome e o titulo da etapa, que o leitor de tela anuncia. */}
      <div ref={stepRegionRef} role="group" aria-label={STEP_TITLES[step]} tabIndex={-1} className={styles.stepRegion}>
        {isFormStep && (
          <PasswordChangeFormStep
            formId={formId}
            form={form}
            email={user.email}
            context={context.data}
            isContextLoading={context.isLoading}
            lockedUntil={lockedUntil}
            isFrozen={isSessionLost}
            serverError={changeError.serverError}
            shakeField={shakeField}
            now={now}
            onShakeEnd={() => setShakeField(null)}
            onSubmit={handleSubmit}
            onForgotPassword={goToForgot}
          />
        )}
        {isForgotStep && <ForgotPasswordStep email={user.email} serverError={resetError.serverError} />}
        {isSentStep && (
          <ResetLinkSentStep
            email={user.email}
            isResending={isSendingLink}
            serverError={resetError.serverError}
            onResend={handleResendLink}
          />
        )}
        {stage.step === "done" && <PasswordChangedStep email={user.email} outcome={stage.outcome} now={now} />}
      </div>
    </ModalNext>
  );
}
