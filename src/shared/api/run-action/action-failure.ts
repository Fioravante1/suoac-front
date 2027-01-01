import { API_UNAVAILABLE_CODE, isApiUnavailableError } from "@/shared/api/request-timeout";
import {
  PASSWORD_CHANGE_REQUIRED_CODE,
  PASSWORD_CHANGE_REQUIRED_MESSAGE,
  SESSION_EXPIRED_CODE,
  SESSION_EXPIRED_DIGEST,
} from "@/shared/auth/constants";

import type { ActionFailure, ActionFieldFailure } from "../http-client/types";

/** Texto fixo, ou a escolha de quem nao pode repassar toda mensagem da API. */
export type FailureMessage = string | ((error: unknown) => string);

interface ActionFailureOptions {
  failureMessage: FailureMessage;
  /** Inclui `status`, `field` e `fields`, para o formulario apontar o campo recusado. */
  withFieldErrors?: boolean;
}

type ErrorDetails = Error & { digest?: unknown; status?: unknown; body?: Record<string, unknown> };

function isFieldFailure(item: unknown): item is ActionFieldFailure {
  if (typeof item !== "object" || item === null) return false;

  const { field, message } = item as Partial<ActionFieldFailure>;

  return typeof field === "string" && typeof message === "string";
}

function readFieldErrors({ status, body }: ErrorDetails): Partial<ActionFailure> {
  const field = body?.field;
  const fields = Array.isArray(body?.fields) ? body.fields.filter(isFieldFailure) : [];

  return {
    ...(typeof status === "number" ? { status } : {}),
    ...(typeof field === "string" ? { field } : {}),
    ...(fields.length > 0 ? { fields } : {}),
  };
}

function readCode(error: ErrorDetails): string | undefined {
  if (error.digest === SESSION_EXPIRED_DIGEST) return SESSION_EXPIRED_CODE;
  if (isApiUnavailableError(error)) return API_UNAVAILABLE_CODE;
  if (typeof error.body?.code === "string") return error.body.code;
  // A API nao manda `code` nesta recusa: a traducao do texto fica aqui, e a tela so olha o `code`.
  if (error.message === PASSWORD_CHANGE_REQUIRED_MESSAGE) return PASSWORD_CHANGE_REQUIRED_CODE;

  return undefined;
}

function readMessage(error: unknown, failureMessage: FailureMessage): string {
  if (typeof failureMessage === "function") return failureMessage(error);

  return error instanceof Error ? error.message || failureMessage : failureMessage;
}

/** Converte o erro capturado na falha da acao. Le por forma, sem depender da classe do erro. */
export function toActionFailure(
  error: unknown,
  { failureMessage, withFieldErrors = false }: ActionFailureOptions,
): ActionFailure {
  const failure: ActionFailure = { success: false, error: readMessage(error, failureMessage) };

  if (!(error instanceof Error)) return failure;

  const code = readCode(error);

  return {
    ...failure,
    ...(withFieldErrors ? readFieldErrors(error) : {}),
    ...(code ? { code } : {}),
  };
}
