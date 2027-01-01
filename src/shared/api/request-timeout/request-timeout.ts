/** Prazo das chamadas comuns, da ida ate o fim do corpo, com a renovacao e a repeticao incluidas. */
export const DEFAULT_TIMEOUT_MS = 15_000;

/** Prazo da exportacao de PDF e planilha, que a API monta na hora. */
export const EXPORT_TIMEOUT_MS = 60_000;

export const READ_TIMEOUT_MESSAGE = "O servidor demorou para responder. Tente de novo em instantes.";

/** Sem resposta, a alteracao pode ter sido gravada: a mensagem nao manda simplesmente repetir. */
export const WRITE_TIMEOUT_MESSAGE =
  "O servidor demorou para responder, e não sabemos se a alteração foi salva. Confira antes de tentar de novo.";

/** A renovacao vem antes de a API aceitar o pedido: aqui e certo que nada foi alterado. */
export const RENEWAL_UNAVAILABLE_MESSAGE =
  "Não foi possível confirmar sua sessão agora, e nada foi alterado. Tente de novo em instantes.";

/**
 * O `digest` do erro de API sem resposta. Em producao, o Next troca a mensagem do erro lancado por uma
 * Server Action, mas preserva o `digest`.
 */
export const API_UNAVAILABLE_DIGEST = "SUOAC_API_UNAVAILABLE";

/** O `code` da falha de uma Server Action quando a API nao respondeu. */
export const API_UNAVAILABLE_CODE = "API_UNAVAILABLE";

export function isApiUnavailableError(error: unknown): boolean {
  return error instanceof Error && "digest" in error && error.digest === API_UNAVAILABLE_DIGEST;
}

/** A mensagem de API sem resposta, quando for o caso; senao, a de quem chamou. */
export function unavailableMessageOr(error: unknown, fallback: string): string {
  return isApiUnavailableError(error) ? (error as Error).message : fallback;
}
