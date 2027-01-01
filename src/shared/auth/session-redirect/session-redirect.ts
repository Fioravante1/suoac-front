/**
 * Por que este módulo existe (decisão de arquitetura — Next.js 16):
 *
 * O cenário "sessão expira no meio do uso, sem navegação" não tem primitivo
 * estável no Next 16. As alternativas idiomáticas foram avaliadas e descartadas
 * com base na documentação local (`node_modules/next/dist/docs/`):
 *
 * - `redirect()` dentro do `http-client`: a doc orienta chamar redirect fora de
 *   blocos `try` ("redirect should be called outside the try block"), e todas as
 *   mutations usam o padrão `ActionResult` com try/catch — o NEXT_REDIRECT seria
 *   engolido. O escape hatch (`unstable_rethrow`) é API instável.
 * - `unauthorized()` + `unauthorized.tsx`: é a API feita para este caso, mas é
 *   experimental no Next 16 (flag `experimental.authInterrupts`).
 *
 * Por isso a detecção é feita em sinais que sobrevivem à produção (valor
 * retornado em `ActionResult.error` e estado da sessão no `SessionGuard` — a
 * mensagem de erros lançados por Server Actions é sanitizada em prod), e o
 * redirect usa hard navigation para resetar o estado client-side (cache do
 * React Query) entre sessões.
 *
 * TODO(next): quando `authInterrupts` estabilizar, migrar para `unauthorized()`
 * no `http-client` + `unauthorized.tsx`, e remover este módulo, o
 * `SessionGuard` e a detecção no `useServerError`/`query-client`.
 */
/*
 * Do modulo, nao do barril `@/shared/lib`: o barril reexporta `useServerError`,
 * que importa este arquivo — importar por ele fecharia um ciclo.
 */
import { hardNavigate } from "@/shared/lib/navigation";

import {
  PASSWORD_CHANGE_REQUIRED_CODE,
  PASSWORD_CHANGE_REQUIRED_MESSAGE,
  SESSION_EXPIRED_CODE,
  SESSION_EXPIRED_DIGEST,
  SESSION_EXPIRED_MESSAGE,
} from "../constants";

const CHANGE_PASSWORD_PATH = "/change-password";

let isRedirecting = false;

/** Por que a tela esta de saida: a sessao expirou, outra conta entrou ou a pessoa saiu em outra aba. */
export type SessionRedirectReason = "expired" | "account-switched" | "signed-out";

type SessionRedirectListener = (reason: SessionRedirectReason) => void;

const listeners = new Set<SessionRedirectListener>();

/**
 * Registra um listener notificado no instante em que a tela privada deixa de valer, com o motivo,
 * em qualquer caminho (query, mutation, SessionGuard ou aviso de outra aba).
 * Permite exibir feedback visual enquanto a hard navigation carrega o login.
 * Retorna a função de unsubscribe.
 */
export function subscribeToSessionRedirect(listener: SessionRedirectListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** O `code` da falha de uma ação (`ActionFailure`). */
function hasFailureCode(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

/** O texto do erro lançado, da falha de uma ação ou o próprio valor, quando já é texto. */
function readErrorText(error: unknown): unknown {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null && "error" in error) return error.error;

  return error;
}

/**
 * Indica se o erro representa uma sessão expirada.
 *
 * Aceita a falha de uma ação (`ActionFailure`, pelo `code`), um `Error` (caminho de query, que
 * lança) ou uma `string`, a rede para as ações que ainda não devolvem `code`. A detecção por string
 * é confiável em produção porque vem de um valor de retorno. No erro lançado por uma
 * Server Action, o Next.js troca a mensagem no build de prod e preserva o `digest`,
 * que `HttpError` preenche.
 */
export function isSessionExpiredError(error: unknown): boolean {
  if (error instanceof Error && "digest" in error && error.digest === SESSION_EXPIRED_DIGEST) return true;

  return hasFailureCode(error, SESSION_EXPIRED_CODE) || readErrorText(error) === SESSION_EXPIRED_MESSAGE;
}

/**
 * Redireciona para `/login` sinalizando sessão expirada.
 *
 * Usa hard navigation (`window.location`) de propósito: reseta todo o estado
 * client-side (cache do React Query, contexto) e garante que o proxy reavalie a
 * sessão. Idempotente — dispara no máximo uma vez por ciclo de vida da página.
 */
export function redirectToSessionExpired(): void {
  if (isRedirecting || typeof window === "undefined") return;

  isRedirecting = true;
  listeners.forEach((listener) => listener("expired"));

  const returnUrl = window.location.pathname + window.location.search;
  const params = new URLSearchParams({ sessionExpired: "true", returnUrl });
  hardNavigate(`/login?${params.toString()}`);
}

/**
 * Trava a tela e avisa quem mostra o motivo. O bloqueio vale na hora, sem esperar o React: ate o proximo
 * documento abrir, um clique aqui sairia em nome da conta nova. O foco sai junto porque o botao focado
 * ainda aceita Enter por um instante depois do `inert`.
 */
function leaveScreen(reason: SessionRedirectReason, path: string): void {
  if (isRedirecting || typeof window === "undefined") return;

  isRedirecting = true;
  document.body.inert = true;
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  listeners.forEach((listener) => listener(reason));
  hardNavigate(path);
}

/** Recarrega a tela atual porque os cookies passaram a ser de outra conta (ver `AccountGuard`). */
export function reloadAsCurrentAccount(): void {
  leaveScreen("account-switched", window.location.pathname + window.location.search);
}

/** Leva a entrada porque a pessoa saiu em outra aba. Sem `returnUrl`: quem entrar pode ser outra conta. */
export function leaveAfterSignOut(): void {
  leaveScreen("signed-out", "/login");
}

/**
 * Indica se o erro representa a exigência de troca de senha obrigatória (403 do
 * backend em qualquer rota enquanto a flag estiver ativa). Aceita o mesmo que
 * `isSessionExpiredError`.
 */
export function isPasswordChangeRequiredError(error: unknown): boolean {
  return (
    hasFailureCode(error, PASSWORD_CHANGE_REQUIRED_CODE) || readErrorText(error) === PASSWORD_CHANGE_REQUIRED_MESSAGE
  );
}

/**
 * Rede de segurança: redireciona para a tela de definição de senha quando a API
 * responde 403 de troca obrigatória em páginas já carregadas (navegação normal é
 * coberta pelo proxy). Usa hard navigation e compartilha o gate `isRedirecting`
 * com o redirect de sessão — no máximo um redirect por ciclo de vida da página.
 */
export function redirectToPasswordChangeRequired(): void {
  if (isRedirecting || typeof window === "undefined") return;

  isRedirecting = true;
  hardNavigate(CHANGE_PASSWORD_PATH);
}

/**
 * Leva à tela certa quando o erro é de autenticação: sessão expirada ou troca de senha
 * obrigatória. Devolve `true` se redirecionou, para quem chama não mostrar o erro também.
 * Aceita `Error` (queries), a falha de uma ação ou `string`.
 */
export function redirectOnAuthError(error: unknown): boolean {
  if (isSessionExpiredError(error)) {
    redirectToSessionExpired();
    return true;
  }

  if (isPasswordChangeRequiredError(error)) {
    redirectToPasswordChangeRequired();
    return true;
  }

  return false;
}

/** @internal Exported for testing only */
export function resetSessionRedirect(): void {
  isRedirecting = false;
  document.body.inert = false;
}
