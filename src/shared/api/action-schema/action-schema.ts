import { z } from "zod";

const INVALID_PAYLOAD_MESSAGE = "Revise os campos destacados e tente novamente.";

/** Letras, números, hífen e sublinhado: o que cabe num trecho do caminho da API. */
const ID_REGEX = /^[\w-]+$/;
const DATE_TIME_REGEX = /^\d{4}-\d{2}-\d{2}/;

/** Identificador que entra no caminho da chamada. A API confere se ele existe. */
export function actionId(message: string) {
  return z.string({ error: message }).regex(ID_REGEX, message);
}

/** Data e hora em ISO 8601. */
export function actionDateTime() {
  return z
    .string()
    .regex(DATE_TIME_REGEX)
    .refine((value) => !Number.isNaN(Date.parse(value)));
}

/**
 * O corpo da ação. Qualquer problema vira uma mensagem só, que a pessoa pode ler: o formulário já apontou
 * o campo antes do envio, e o texto padrão do Zod não serve para a tela.
 */
export function actionPayload<TSchema extends z.ZodType>(schema: TSchema, message = INVALID_PAYLOAD_MESSAGE) {
  return z.unknown().transform((value, context): z.output<TSchema> => {
    const parsed = schema.safeParse(value);

    if (parsed.success) return parsed.data;

    context.addIssue({ code: "custom", message });

    return z.NEVER;
  });
}
