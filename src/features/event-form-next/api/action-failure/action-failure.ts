/** Um campo recusado, quando a API recusa mais de um de uma vez (`fields` do corpo do erro). */
export interface EventFormFieldFailure {
  field: string;
  message: string;
}

/** Falha de uma Server Action do formulário: a mensagem e o que a API disse sobre ela. */
export interface EventFormFailure {
  success: false;
  error: string;
  /** Status HTTP da recusa da API; ausente quando a falha foi de rede ou local. */
  status?: number;
  /** Campo do payload que a API apontou (`field` do corpo do erro), quando apontou. */
  field?: string;
  /** Todos os campos recusados, quando a API manda mais de um; `field` é o primeiro. */
  fields?: EventFormFieldFailure[];
  /** Código de máquina do erro (`code` do corpo), para os casos sem campo. */
  code?: string;
}

export type EventFormActionResult<T = void> = { success: true; data: T } | EventFormFailure;

function readFields(value: unknown): EventFormFieldFailure[] | undefined {
  if (!Array.isArray(value)) return undefined;

  const fields = value.filter(
    (item): item is EventFormFieldFailure =>
      typeof item === "object" &&
      item !== null &&
      typeof (item as EventFormFieldFailure).field === "string" &&
      typeof (item as EventFormFieldFailure).message === "string",
  );

  return fields.length > 0 ? fields : undefined;
}

/**
 * Converte o que a Server Action capturou na falha do formulário, preservando `status` e o que o
 * corpo do erro traz (`field`, `fields`, `code`) para a tela apontar o campo certo. Lê por forma, e
 * não por `instanceof`, porque a classe só existe no servidor.
 */
export function toEventFormFailure(error: unknown, fallbackMessage: string): EventFormFailure {
  if (!(error instanceof Error)) return { success: false, error: fallbackMessage };

  const { status, body } = error as Error & { status?: unknown; body?: Record<string, unknown> };
  const field = body?.field;
  const code = body?.code;
  const fields = readFields(body?.fields);

  return {
    success: false,
    error: error.message || fallbackMessage,
    ...(typeof status === "number" ? { status } : {}),
    ...(typeof field === "string" ? { field } : {}),
    ...(fields ? { fields } : {}),
    ...(typeof code === "string" ? { code } : {}),
  };
}
