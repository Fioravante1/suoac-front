"use client";

import { useCallback, useState } from "react";

import { redirectOnAuthError } from "@/shared/auth/session-redirect";

const DEFAULT_SERVER_ERROR_MESSAGE = "Ocorreu um erro inesperado.";

/** A falha de uma ação (`ActionFailure`): o `code` decide o destino, e `error` é o que aparece. */
interface ServerFailure {
  error?: string;
  code?: string;
}

type ServerError = ServerFailure | string | null;

interface UseServerErrorReturn {
  serverError: string | null;
  clearServerError: () => void;
  showServerError: (error?: ServerError, fallbackMessage?: string) => void;
}

export function useServerError(): UseServerErrorReturn {
  const [serverError, setServerError] = useState<string | null>(null);

  const clearServerError = useCallback(() => {
    setServerError(null);
  }, []);

  const showServerError = useCallback((error?: ServerError, fallbackMessage = DEFAULT_SERVER_ERROR_MESSAGE) => {
    // Sessão expirada e troca de senha obrigatória não são erro
    // de formulário: levam ao login ou à definição de senha, em vez de mostrar a mensagem inline.
    if (redirectOnAuthError(error)) return;

    const message = typeof error === "string" ? error : error?.error;
    const normalizedError = message?.trim();

    setServerError(normalizedError && normalizedError.length > 0 ? normalizedError : fallbackMessage);
  }, []);

  return { serverError, clearServerError, showServerError };
}
