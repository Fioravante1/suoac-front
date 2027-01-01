import "server-only";

import type { z } from "zod";

import { SESSION_EXPIRED_DIGEST, SESSION_EXPIRED_MESSAGE } from "@/shared/auth/constants";
import { getSession, type SessionUser } from "@/shared/auth/session";

import { HttpError } from "../http-client";

type ReadHandler = (
  request: Request,
  context: { params: Promise<Record<string, string | string[] | undefined>> },
) => Promise<Response>;

const INVALID_PARAMS_MESSAGE = "Parâmetros inválidos.";
const GENERIC_ERROR = "Não foi possível carregar os dados. Tente novamente.";

/** Dado pessoal não fica em cache nenhum: nem do navegador, nem de intermediário. */
const NO_STORE = { "Cache-Control": "no-store" };

function failure(statusCode: number, message: string, code?: string): Response {
  return Response.json({ statusCode, message, ...(code && { code }) }, { status: statusCode, headers: NO_STORE });
}

function toFailure(error: unknown): Response {
  if (!(error instanceof HttpError)) {
    // A Server Action deixava o Next registrar a falha inesperada; aqui ela vira resposta, e sumiria do log.
    console.error(error);
    return failure(500, GENERIC_ERROR);
  }

  const apiCode = error.body?.code;

  return failure(error.status, error.message, error.digest ?? (typeof apiCode === "string" ? apiCode : undefined));
}

/**
 * Cria o `GET` de uma leitura do navegador (`app/api/**`). Confere a sessão, valida os parâmetros e devolve
 * o que `read` trouxer; a falha sai como `{ statusCode, message, code? }`, com o status da API.
 *
 * Só chega a `read` o que o `schema` declara: parâmetro desconhecido é descartado, e o do caminho vence o
 * de mesmo nome na busca. Cada rota lê um recurso conhecido, e nenhuma repassa endereço ou parâmetro à API.
 */
export function createReadHandler<Schema extends z.ZodType>(
  schema: Schema,
  read: (params: z.output<Schema>, session: SessionUser) => Promise<unknown>,
): ReadHandler {
  return async function GET(request, { params }) {
    const session = await getSession();

    if (!session) return failure(401, SESSION_EXPIRED_MESSAGE, SESSION_EXPIRED_DIGEST);

    const query = Object.fromEntries(new URL(request.url).searchParams);
    const parsed = schema.safeParse({ ...query, ...(await params) });

    if (!parsed.success) return failure(400, INVALID_PARAMS_MESSAGE);

    try {
      return Response.json((await read(parsed.data, session)) ?? null, { headers: NO_STORE });
    } catch (error) {
      return toFailure(error);
    }
  };
}
