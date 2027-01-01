import "server-only";

import { getSession } from "@/shared/auth/session";
import { SESSION_EXPIRED_MESSAGE } from "@/shared/auth/constants";

import { httpClientRaw, HttpError } from "../http-client";
import { EXPORT_TIMEOUT_MS } from "../request-timeout";

type Session = NonNullable<Awaited<ReturnType<typeof getSession>>>;

interface ProxyFileOptions {
  /** O caminho na API, montado com a sessão de quem pede. */
  buildPath: (session: Session) => string;
  /** Usados só quando a API não manda os cabeçalhos. */
  fallbackContentType: string;
  fallbackFilename: string;
  /** Mensagem da falha que não traz texto. */
  failureMessage: string;
}

/** `message` da API é texto, ou lista de textos quando ela recusa vários campos. */
function readMessage(value: unknown): string | null {
  if (typeof value === "string" && value.length > 0) return value;
  if (Array.isArray(value) && value.length > 0) return value.map(String).join(", ");

  return null;
}

function readErrorText(text: string): string | null {
  try {
    return readMessage((JSON.parse(text) as { message?: unknown }).message);
  } catch {
    return readMessage(text);
  }
}

export function fileErrorResponse(statusCode: number, message: string): Response {
  return Response.json({ statusCode, message }, { status: statusCode });
}

/**
 * Busca um arquivo na API e o repassa ao navegador, com o prazo de `EXPORT_TIMEOUT_MS`. Só para Route
 * Handler, que também precisa declarar o `maxDuration`.
 *
 * Toda falha vira JSON `{ statusCode, message }` com o status da API; a sessão expirada é `401`, que a
 * tela reconhece para levar à entrada.
 */
export async function proxyFileResponse({
  buildPath,
  fallbackContentType,
  fallbackFilename,
  failureMessage,
}: ProxyFileOptions): Promise<Response> {
  const session = await getSession();

  if (!session) return fileErrorResponse(401, SESSION_EXPIRED_MESSAGE);

  try {
    const upstream = await httpClientRaw(buildPath(session), { timeoutMs: EXPORT_TIMEOUT_MS });

    if (!upstream.ok) {
      return fileErrorResponse(upstream.status, readErrorText(await upstream.text()) ?? failureMessage);
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": upstream.headers.get("Content-Type") ?? fallbackContentType,
        "Content-Disposition":
          upstream.headers.get("Content-Disposition") ?? `attachment; filename="${fallbackFilename}"`,
      },
    });
  } catch (error) {
    if (error instanceof HttpError) return fileErrorResponse(error.status, error.message);

    return fileErrorResponse(500, failureMessage);
  }
}
