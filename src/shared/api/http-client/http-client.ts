import "server-only";

import { getAccessToken, deleteSession } from "@/shared/auth/session";
import { refreshSession } from "@/shared/auth/refresh-session";
import { readRenewalOutcome } from "@/shared/auth/renewal-outcome";
import { SESSION_EXPIRED_DIGEST, SESSION_EXPIRED_MESSAGE } from "@/shared/auth/constants";

import {
  API_UNAVAILABLE_DIGEST,
  DEFAULT_TIMEOUT_MS,
  READ_TIMEOUT_MESSAGE,
  RENEWAL_UNAVAILABLE_MESSAGE,
  WRITE_TIMEOUT_MESSAGE,
} from "../request-timeout";

import { getBffOriginHeaders } from "./client-ip-headers";

export class HttpError extends Error {
  /**
   * O que sobrevive quando o erro atravessa uma Server Action: em producao, o Next troca a mensagem do
   * erro lancado e preserva o `digest`.
   */
  readonly digest?: string;

  constructor(
    public readonly status: number,
    message: string,
    /** Corpo JSON da resposta de erro, quando houver (`code`, `field`, `fields`, `remainingAttempts`, `lockedUntil`...). */
    public readonly body?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "HttpError";
    if (message === SESSION_EXPIRED_MESSAGE) this.digest = SESSION_EXPIRED_DIGEST;
  }
}

/** A API nao respondeu no prazo, ou nao respondeu a renovacao da sessao. */
export class ApiUnavailableError extends HttpError {
  override readonly digest = API_UNAVAILABLE_DIGEST;

  constructor(status: 503 | 504, message: string) {
    super(status, message);
    this.name = "ApiUnavailableError";
  }
}

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface HttpClientOptions {
  method?: HttpMethod;
  body?: Record<string, unknown>;
  headers?: Record<string, string>;
  /**
   * Endpoint publico: nao le o token da sessao, nao o envia e nao tenta renovar
   * em `401`.
   *
   * Nao e so economia de cabecalho. A renovacao escreve cookie, e escrever
   * cookie e permitido apenas em Server Action e Route Handler — num Server
   * Component, o Next lanca `ReadonlyRequestCookiesError`, que nao e
   * `HttpError` e chega ao chamador como falha sem veredito. Endpoint publico
   * chamado em render precisa ficar fora dessa maquinaria.
   */
  anonymous?: boolean;
  /**
   * Prazo da chamada inteira: conexao, corpo, renovacao e repeticao dividem o mesmo relogio. O padrao e
   * `DEFAULT_TIMEOUT_MS`; exportacao de arquivo usa `EXPORT_TIMEOUT_MS`.
   */
  timeoutMs?: number;
}

/**
 * Roda a chamada com prazo. Esgotado o prazo, a chamada **nao e repetida**: numa alteracao, a API pode
 * ter gravado sem conseguir responder, e a mensagem diz isso.
 */
async function withDeadline<T>(options: HttpClientOptions, run: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const signal = AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  try {
    return await run(signal);
  } catch (error) {
    if (!signal.aborted || error instanceof HttpError) throw error;

    const isRead = (options.method ?? "GET") === "GET";
    throw new ApiUnavailableError(504, isRead ? READ_TIMEOUT_MESSAGE : WRITE_TIMEOUT_MESSAGE);
  }
}

async function performRequest(
  path: string,
  options: HttpClientOptions,
  token: string | null,
  signal: AbortSignal,
): Promise<Response> {
  const { method = "GET", body, headers = {} } = options;

  const baseUrl = process.env.API_BASE_URL;

  if (!baseUrl) {
    throw new Error("API_BASE_URL is not configured");
  }

  const bffHeaders = await getBffOriginHeaders();

  return fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...bffHeaders,
      ...headers,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal,
  });
}

/**
 * Trata o que o proxy concluiu ao renovar a sessao desta requisicao (`renewSession`). So a sessao dada
 * por encerrada apaga os cookies: nos outros casos eles sao de outra conta, ou podem valer.
 */
export async function assertRenewalSucceeded(): Promise<void> {
  const outcome = await readRenewalOutcome();

  if (outcome === null) return;
  if (outcome === "unavailable") throw new ApiUnavailableError(503, RENEWAL_UNAVAILABLE_MESSAGE);
  if (outcome === "ended") await deleteSession();

  throw new HttpError(401, SESSION_EXPIRED_MESSAGE);
}

/** O token que acompanha a chamada; `null` quando ela e anonima ou nao ha sessao. */
async function readRequestToken(options: HttpClientOptions): Promise<string | null> {
  if (options.anonymous) return null;

  await assertRenewalSucceeded();

  return getAccessToken();
}

/**
 * Renova dentro da propria chamada: a reserva do proxy, para o token que ele nao viu vencer.
 *
 * Recusada, **nao apaga os cookies**: outra aba pode ter renovado antes, e os cookies novos dela seriam
 * apagados juntos. O navegador vai a entrada com `sessionExpired=true`, onde o proxy confere a sessao com
 * os cookies daquele instante e devolve a pessoa a pagina ou encerra de vez.
 */
async function renewAccessToken(signal: AbortSignal): Promise<string> {
  const result = await refreshSession(signal);

  if (result.status === "renewed") return result.accessToken;
  if (result.status === "refused") throw new HttpError(401, SESSION_EXPIRED_MESSAGE);

  throw new ApiUnavailableError(503, RENEWAL_UNAVAILABLE_MESSAGE);
}

async function readErrorBody(response: Response): Promise<Record<string, unknown> | undefined> {
  try {
    const errorBody: unknown = await response.json();

    if (typeof errorBody !== "object" || errorBody === null || Array.isArray(errorBody)) return undefined;

    return errorBody as Record<string, unknown>;
  } catch {
    // Corpo ausente ou que nao e JSON: so o status descreve a falha.
    return undefined;
  }
}

/** `message` e texto, ou lista de textos quando o ValidationPipe do backend recusa varios campos (`400`). */
function readMessage(body: Record<string, unknown> | undefined): string | undefined {
  const message = body?.message;

  if (typeof message === "string") return message || undefined;
  if (!Array.isArray(message)) return undefined;

  return message.filter((item): item is string => typeof item === "string" && item.length > 0).join(", ") || undefined;
}

async function buildHttpError(response: Response): Promise<HttpError> {
  const body = await readErrorBody(response);

  return new HttpError(response.status, readMessage(body) ?? `Request failed with status ${response.status}`, body);
}

/**
 * Variante de `httpClient` para respostas não-JSON (ex.: binário/PDF). Retorna o `Response` cru,
 * aplicando a mesma lógica de refresh-on-401. O chamador é responsável por consumir o corpo
 * (`body`/`blob`/`text`) e repassar status/headers.
 *
 * - sucesso/erros não-401 → retorna o `Response` cru (o chamador repassa status + corpo);
 * - 401 com token → tenta refresh e refaz a requisição;
 * - 401 sem token → encerra a sessão e lança `HttpError(401, SESSION_EXPIRED_MESSAGE)`;
 * - refresh recusado → lança o mesmo erro, sem apagar os cookies (ver `renewAccessToken`);
 * - prazo esgotado antes do cabeçalho → `ApiUnavailableError`. Depois dele, o prazo continua valendo, e
 *   quem estiver lendo o corpo recebe o erro da leitura;
 * - `anonymous` → sem token e sem refresh: o 401 volta cru, como os demais erros.
 */
export async function httpClientRaw(path: string, options: HttpClientOptions = {}): Promise<Response> {
  const token = await readRequestToken(options);

  return withDeadline(options, async (signal) => {
    const response = await performRequest(path, options, token, signal);

    // Em requisicao anonima nao ha sessao para expirar: o `401` e so mais um
    // status de erro, repassado cru como qualquer outro.
    if (response.status !== 401 || options.anonymous) {
      return response;
    }

    if (!token) {
      await deleteSession();
      throw new HttpError(401, SESSION_EXPIRED_MESSAGE);
    }

    return performRequest(path, options, await renewAccessToken(signal), signal);
  });
}

export async function httpClient<T>(path: string, options: HttpClientOptions = {}): Promise<T> {
  const token = await readRequestToken(options);

  return withDeadline(options, async (signal) => {
    const response = await performRequest(path, options, token, signal);

    if (response.ok) {
      return readBody<T>(response);
    }

    if (response.status !== 401 || !token) {
      throw await buildHttpError(response);
    }

    /*
     * `401` com `code` e recusa de negocio (senha atual incorreta), nao token vencido: o `401` do
     * guard de JWT nao traz `code`. Renovar e refazer a requisicao contaria cada tentativa errada
     * duas vezes no limite de tentativas da API.
     */
    const unauthorized = await buildHttpError(response);

    if (typeof unauthorized.body?.code === "string") {
      throw unauthorized;
    }

    // O `401` do guard vem antes de a API executar qualquer coisa: repetir nao duplica a alteracao.
    const retryResponse = await performRequest(path, options, await renewAccessToken(signal), signal);

    if (!retryResponse.ok) {
      throw await buildHttpError(retryResponse);
    }

    return readBody<T>(retryResponse);
  });
}

async function readBody<T>(response: Response): Promise<T> {
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}
