import "server-only";

import type { z } from "zod";

import type { ActionResult } from "../http-client/types";

import { toActionFailure, type FailureMessage } from "./action-failure";

interface RunActionOptions<TSchema extends z.ZodType, TData> {
  /** O que a acao aceita. A mensagem do primeiro problema e a que a pessoa le. */
  schema: TSchema;
  /** Os argumentos da acao, como chegaram: o tipo deles so vale em compilacao. */
  input: unknown;
  handler: (input: z.output<TSchema>) => Promise<TData>;
  /** Usada quando o erro vem sem texto; como funcao, escolhe a mensagem de todos os erros. */
  failureMessage: FailureMessage;
  withFieldErrors?: boolean;
}

/**
 * `redirect()`, `notFound()` e afins sinalizam por excecao, com `digest` iniciado por `NEXT_`. Precisam
 * chegar ao Next. O `unstable_rethrow` faria o mesmo, mas e API instavel.
 */
function isNextSignal(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("digest" in error)) return false;

  return typeof error.digest === "string" && error.digest.startsWith("NEXT_");
}

/**
 * O corpo de toda Server Action de alteracao: valida a entrada, executa e devolve um `ActionResult`.
 *
 * Server Action e porta publica e recebe qualquer valor, por isso o esquema e obrigatorio. Nao renova a
 * sessao, que e do proxy, nem repete a chamada: sem resposta, a alteracao pode ter sido gravada.
 */
export async function runAction<TSchema extends z.ZodType, TData>({
  schema,
  input,
  handler,
  failureMessage,
  withFieldErrors,
}: RunActionOptions<TSchema, TData>): Promise<ActionResult<TData>> {
  try {
    const parsed = await schema.safeParseAsync(input);

    if (!parsed.success) return { success: false, error: parsed.error.issues[0].message };

    return { success: true, data: await handler(parsed.data) };
  } catch (error) {
    if (isNextSignal(error)) throw error;

    return toActionFailure(error, { failureMessage, withFieldErrors });
  }
}
