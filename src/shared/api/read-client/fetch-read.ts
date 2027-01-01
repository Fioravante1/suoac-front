import { DEFER_RENEWAL_HEADER, RENEWAL_REQUIRED_CODE } from "@/shared/auth/constants";

import { API_UNAVAILABLE_DIGEST, RENEWAL_UNAVAILABLE_MESSAGE } from "../request-timeout";

import { readPaths } from "./read-paths";
import { renewOnce } from "./renew-once";

const FALLBACK_MESSAGE = "Não foi possível carregar os dados. Tente novamente.";

/** Prazo da renovacao dividida, maior que o do servidor: so vale se a conexao cair sem resposta nenhuma. */
const RENEWAL_TIMEOUT_MS = 20_000;

interface FailureBody {
  message?: unknown;
  code?: unknown;
  retryPath?: unknown;
}

/** A falha de uma leitura feita por `fetchRead`, com o status que a API devolveu. */
export class ReadError extends Error {
  /**
   * O `code` da resposta. Tem o nome que o `query-client` já procura em erro de Server Action: é por ele que
   * sessão expirada e API sem resposta são reconhecidas (`isSessionExpiredError`, `isApiUnavailableError`).
   */
  readonly digest?: string;

  constructor(
    readonly status: number,
    message: string,
    code?: string,
  ) {
    super(message);
    this.name = "ReadError";
    this.digest = code;
  }
}

/** Corpo que não é o JSON combinado (a plataforma cortou a resposta, por exemplo) vale como falha sem mensagem. */
async function readFailure(response: Response): Promise<FailureBody> {
  try {
    return ((await response.json()) ?? {}) as FailureBody;
  } catch {
    return {};
  }
}

function request(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(path, { cache: "no-store", ...init, headers: { Accept: "application/json", ...init.headers } });
}

function toReadError({ status }: Response, { message, code }: FailureBody): ReadError {
  return new ReadError(
    status,
    typeof message === "string" && message ? message : FALLBACK_MESSAGE,
    typeof code === "string" ? code : undefined,
  );
}

async function readResult<T>(response: Response): Promise<T> {
  if (response.ok) return (await response.json()) as T;

  throw toReadError(response, await readFailure(response));
}

/** Renova pela rota própria. A falha tem a forma da de uma leitura, e a tela a trata do mesmo jeito. */
async function renew(): Promise<void> {
  const signal = AbortSignal.timeout(RENEWAL_TIMEOUT_MS);

  try {
    await readResult(await request(readPaths.auth.renewal, { signal }));
  } catch (error) {
    if (!signal.aborted) throw error;

    throw new ReadError(503, RENEWAL_UNAVAILABLE_MESSAGE, API_UNAVAILABLE_DIGEST);
  }
}

/**
 * Lê uma rota interna (`readPaths`) no `queryFn`. Diferente da Server Action, não entra na fila do Next:
 * as consultas de uma tela saem juntas.
 *
 * Com o token vencido, elas dividem uma renovação (`renewOnce`) e cada uma tenta de novo **uma vez**, no
 * endereço que o proxy devolveu: ele leva a conta de quem leu e não renova outra vez, então não há laço. Quem
 * decide que o token venceu é o servidor; o relógio do aparelho não entra na conta.
 *
 * O prazo da leitura é do servidor (`httpClient`), que responde com o erro de API sem resposta.
 */
export async function fetchRead<T>(readPath: string): Promise<T> {
  const response = await request(readPath, { headers: { [DEFER_RENEWAL_HEADER]: "1" } });

  if (response.ok) return (await response.json()) as T;

  const failure = await readFailure(response);

  if (failure.code !== RENEWAL_REQUIRED_CODE || typeof failure.retryPath !== "string") {
    throw toReadError(response, failure);
  }

  await renewOnce(renew);

  return readResult<T>(await request(failure.retryPath));
}
