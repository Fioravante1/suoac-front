import { FIELD_LOCK_HINTS, type FieldLock } from "../event-form-rules";
import type { EventFormValues } from "../event-form-schema";

/** Onde o erro da API aparece: num campo do formulário, na lista de dias ou no aviso geral. */
export type EventFormErrorTarget = keyof Pick<
  EventFormValues,
  | "title"
  | "venue"
  | "ticketPrice"
  | "registrationDeadline"
  | "paymentDeadline"
  | "observations"
  | "type"
  | "days"
  | "congregationIds"
>;

export interface EventFormFieldError {
  target: EventFormErrorTarget;
  message: string;
}

export interface EventFormErrorPlacement {
  /** Os campos que levam erro, cada um com o texto que a pessoa lê junto dele. */
  fieldErrors: EventFormFieldError[];
  /** O aviso geral do formulário, para o que não é de campo ou não coube nos campos. */
  generalMessage: string | null;
}

export interface EventFormApiFailure {
  error: string;
  status?: number;
  /** `field` do corpo do erro. */
  field?: string;
  /** `fields` do corpo do erro: todos os campos recusados, o primeiro igual a `field`. */
  fields?: readonly { field: string; message: string }[];
  /** `code` do corpo do erro. */
  code?: string;
}

/** Em que parte do formulário a chamada que falhou mexia. */
export type EventFormErrorScope = "event" | "days";

/** Códigos que descrevem o evento inteiro e não um campo: vão ao aviso geral, em qualquer chamada. */
const GENERAL_CODES: ReadonlySet<string> = new Set(["EVENT_STATUS_INVALID"]);

/**
 * Recusas de campo travado: a API manda a mesma frase genérica em cada item de `fields` (e, no
 * status, o nome cru dele em inglês), então o formulário escreve o próprio texto, o mesmo da dica
 * do campo travado.
 */
const LOCKED_FIELD_CODES: Readonly<Record<string, FieldLock>> = {
  EVENT_FIELD_NOT_EDITABLE: "status",
  EVENT_FIELD_ROLE_RESTRICTED: "coordinator",
};

const KNOWN_FIELDS: Readonly<Record<string, EventFormErrorTarget>> = {
  title: "title",
  venue: "venue",
  ticketPrice: "ticketPrice",
  registrationDeadline: "registrationDeadline",
  paymentDeadline: "paymentDeadline",
  observations: "observations",
  type: "type",
  days: "days",
  date: "days",
  endDate: "days",
  departureTime: "days",
  returnTime: "days",
  allCongregations: "congregationIds",
  congregationIds: "congregationIds",
};

/** `days.2.date` e `days[2].date` apontam a lista de dias; o resto vem como o campo do payload. */
function resolveFieldName(field: string | undefined): EventFormErrorTarget | null {
  if (!field) return null;

  const root = field.split(/[.[]/)[0] ?? field;

  return KNOWN_FIELDS[root] ?? null;
}

/** Os campos do formulário que a recusa cita, sem repetir e sem depender da ordem de `fields`. */
function listRefusedTargets(failure: EventFormApiFailure): EventFormErrorTarget[] {
  const names = [failure.field, ...(failure.fields ?? []).map((item) => item.field)];
  const targets = names.map(resolveFieldName).filter((target): target is EventFormErrorTarget => target !== null);

  return [...new Set(targets)];
}

/**
 * Decide onde mostrar a recusa da API (`400`, `403`, `409`, `422`), sem tocar no que a pessoa
 * digitou.
 *
 * - Campo travado (`EVENT_FIELD_NOT_EDITABLE`, `EVENT_FIELD_ROLE_RESTRICTED`): cada campo citado
 *   que o formulário tem leva a dica do próprio formulário. Os citados que ele não tem (endereço,
 *   cidade, UF) não aparecem; se nenhum cabe, o aviso geral diz a mesma coisa, sem a frase da API.
 * - Outro `field`: o primeiro campo leva a mensagem dele e os demais vão ao aviso geral.
 * - Sem campo, o `code` de erro do evento inteiro vai ao aviso geral; no resto, a chamada que
 *   falhou decide, a lista de dias para as de dia e o aviso geral para as do evento.
 *
 * A mensagem nunca é lida em busca de palavras: o `400` do ValidationPipe, que não traz campo
 * estruturado, cai no aviso geral.
 */
export function placeEventFormError(failure: EventFormApiFailure, scope: EventFormErrorScope): EventFormErrorPlacement {
  const message = failure.error.trim();
  const lock = failure.code ? LOCKED_FIELD_CODES[failure.code] : undefined;

  if (lock) {
    const hint = FIELD_LOCK_HINTS[lock];
    const fieldErrors = listRefusedTargets(failure).map((target) => ({ target, message: hint }));

    return { fieldErrors, generalMessage: fieldErrors.length > 0 ? null : hint };
  }

  const target = resolveFieldName(failure.field);

  if (target) {
    const [first, ...others] = failure.fields ?? [];
    const fieldMessage = first?.message.trim() || message;
    const generalMessage = others.length > 0 ? others.map((other) => other.message.trim()).join(" ") : null;

    return { fieldErrors: [{ target, message: fieldMessage }], generalMessage };
  }

  if (failure.code && GENERAL_CODES.has(failure.code)) return { fieldErrors: [], generalMessage: message };
  if (scope === "days" && failure.status !== 403)
    return { fieldErrors: [{ target: "days", message }], generalMessage: null };

  return { fieldErrors: [], generalMessage: message };
}
