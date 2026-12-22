import { EVENT_DAY_STATUSES, EVENT_UPDATE_FIELDS } from "@/entities/event";

import { sameCongregationIds, sortCongregationIds } from "../event-congregations";
import { canEditDayTimes, canRemoveDay, getFieldLock, type EventFormAccess } from "../event-form-rules";
import type { EventFormValues } from "../event-form-schema";

/** Os campos do evento que o formulário envia em `PATCH /events/:id`. */
export type EventFieldChanges = Partial<
  Pick<
    EventFormValues,
    | "title"
    | "venue"
    | "ticketPrice"
    | "registrationDeadline"
    | "paymentDeadline"
    | "observations"
    | "allCongregations"
    | "congregationIds"
  >
>;

export interface DayTimesChanges {
  departureTime?: string;
  returnTime?: string;
}

/** Uma chamada à API que o salvar da edição precisa fazer. */
export type SaveStep =
  | { kind: "update-event"; fields: EventFieldChanges }
  | { kind: "add-day"; rowIndex: number; day: { date: string; departureTime: string; returnTime: string } }
  | { kind: "update-day"; dayId: string; times: DayTimesChanges }
  | { kind: "remove-day"; dayId: string };

function toCents(price: string): number {
  return Math.round(Number(price.trim().replace(",", ".")) * 100);
}

function assignParticipationChanges(
  fields: EventFieldChanges,
  values: EventFormValues,
  baseline: EventFormValues,
  access: EventFormAccess,
) {
  if (getFieldLock(access, EVENT_UPDATE_FIELDS.ALL_CONGREGATIONS)) return;

  const participationChanged =
    values.allCongregations !== baseline.allCongregations ||
    (!values.allCongregations && !sameCongregationIds(values.congregationIds, baseline.congregationIds));

  if (!participationChanged) return;

  fields.allCongregations = values.allCongregations;
  if (!values.allCongregations) fields.congregationIds = sortCongregationIds(values.congregationIds);
}

function applyUpdateEventStep(current: EventFormValues, fields: EventFieldChanges): EventFormValues {
  const next: EventFormValues = { ...current, ...fields };

  if (fields.allCongregations === true) next.congregationIds = [];

  return next;
}

function pickChangedFields(values: EventFormValues, baseline: EventFormValues, access: EventFormAccess) {
  const fields: EventFieldChanges = {};
  const candidates = [
    ["title", EVENT_UPDATE_FIELDS.TITLE, values.title.trim() !== baseline.title.trim()],
    ["venue", EVENT_UPDATE_FIELDS.VENUE, values.venue.trim() !== baseline.venue.trim()],
    ["ticketPrice", EVENT_UPDATE_FIELDS.TICKET_PRICE, toCents(values.ticketPrice) !== toCents(baseline.ticketPrice)],
    [
      "registrationDeadline",
      EVENT_UPDATE_FIELDS.REGISTRATION_DEADLINE,
      values.registrationDeadline !== baseline.registrationDeadline,
    ],
    ["paymentDeadline", EVENT_UPDATE_FIELDS.PAYMENT_DEADLINE, values.paymentDeadline !== baseline.paymentDeadline],
    [
      "observations",
      EVENT_UPDATE_FIELDS.OBSERVATIONS,
      (values.observations ?? "").trim() !== (baseline.observations ?? "").trim(),
    ],
  ] as const;

  candidates.forEach(([name, field, changed]) => {
    if (!changed || getFieldLock(access, field)) return;

    Object.assign(fields, { [name]: values[name] });
  });

  assignParticipationChanges(fields, values, baseline, access);

  return fields;
}

/**
 * O que salvar na edição, em ordem: o evento (a recusa mais provável vem primeiro, sem deixar
 * nada para trás), as remoções que deixam o evento com algum dia salvo, os dias novos, os
 * horários dos dias salvos e, por último, a remoção que tiraria o último dia salvo.
 *
 * A API recusa tirar o último dia e recusa passar de 14. Por isso as remoções que sobram dias vêm
 * antes das adições (trocar um dos 14 dias não chega a 15) e a que zeraria o evento vem depois
 * delas (trocar o único dia salvo por um novo). Só entra o que mudou em relação ao que o
 * formulário abriu, e só o que o status e o papel deixam alterar, para o assistente nunca tomar
 * `403` por um prazo que nem pôde mexer.
 */
export function planEventSave(values: EventFormValues, baseline: EventFormValues, access: EventFormAccess): SaveStep[] {
  const steps: SaveStep[] = [];
  const fields = pickChangedFields(values, baseline, access);

  if (Object.keys(fields).length > 0) steps.push({ kind: "update-event", fields });

  // Os dias salvos que o formulário tirou e que o status e o papel deixam remover. A conta de
  // `canRemoveDay` é a dos dias que o evento terá no fim: os que sobram na lista, mais o removido.
  const removals = baseline.days.filter((saved) => {
    const stillThere = values.days.some((day) => day.id === saved.id);

    return Boolean(saved.id) && !stillThere && canRemoveDay(access, saved, values.days.length + 1);
  });
  const toSteps = (days: typeof removals): SaveStep[] =>
    days.flatMap((saved) => (saved.id ? [{ kind: "remove-day" as const, dayId: saved.id }] : []));
  // Remover antes só enquanto sobrar algum dia salvo; o resto espera as adições.
  const earlyRemovals = removals.slice(0, Math.max(baseline.days.length - 1, 0));
  const lateRemovals = removals.slice(earlyRemovals.length);

  steps.push(...toSteps(earlyRemovals));

  values.days.forEach((day, rowIndex) => {
    if (day.id) return;

    steps.push({
      kind: "add-day",
      rowIndex,
      day: { date: day.date, departureTime: day.departureTime, returnTime: day.returnTime },
    });
  });

  values.days.forEach((day) => {
    const saved = baseline.days.find((candidate) => candidate.id === day.id);

    if (!day.id || !saved || !canEditDayTimes(access, day)) return;

    const times: DayTimesChanges = {};

    if (day.departureTime !== saved.departureTime) times.departureTime = day.departureTime;
    if (day.returnTime !== saved.returnTime) times.returnTime = day.returnTime;
    if (Object.keys(times).length > 0) steps.push({ kind: "update-day", dayId: day.id, times });
  });

  steps.push(...toSteps(lateRemovals));

  return steps;
}

/** O que um passo devolveu: o dia criado leva o `id` que a linha passa a ter. */
export interface CompletedStep {
  step: SaveStep;
  /** Id do dia criado, nos passos `add-day`. */
  createdDayId?: string;
}

/** O que a API respondeu a um passo: sucesso, com o id do dia criado, ou a falha. */
export type StepOutcome<TFailure> = { success: true; createdDayId?: string } | { success: false; failure: TFailure };

export type SaveRunResult<TFailure> =
  | { ok: true; completed: CompletedStep[] }
  | { ok: false; completed: CompletedStep[]; failedStep: SaveStep; failure: TFailure };

/**
 * Executa os passos um a um e para na primeira falha. O que já passou volta em `completed`, para
 * quem chamou fazer o formulário refletir o que a API já gravou e não repetir o passo no reenvio.
 * A rejeição de um passo (rede, deploy novo) conta como falha dele, via `onRejected`: perdê-la num
 * `catch` mais acima apagaria o `completed`, e o reenvio repetiria o que já foi gravado.
 */
export async function runSaveSteps<TFailure>(
  steps: readonly SaveStep[],
  execute: (step: SaveStep) => Promise<StepOutcome<TFailure>>,
  onRejected: (error: unknown) => TFailure,
): Promise<SaveRunResult<TFailure>> {
  const completed: CompletedStep[] = [];

  for (const step of steps) {
    const outcome = await execute(step).catch(
      (error: unknown): StepOutcome<TFailure> => ({
        success: false,
        failure: onRejected(error),
      }),
    );

    if (!outcome.success) {
      return { ok: false, completed, failedStep: step, failure: outcome.failure };
    }

    completed.push({ step, createdDayId: outcome.createdDayId });
  }

  return { ok: true, completed };
}

/**
 * O que o formulário passa a ter como "salvo" depois dos passos que a API já aceitou: a base com
 * que o próximo salvar compara. A linha do dia criado ganha o `id` que a API deu.
 */
export function applyCompletedSteps(
  baseline: EventFormValues,
  values: EventFormValues,
  completed: readonly CompletedStep[],
): EventFormValues {
  return completed.reduce<EventFormValues>((current, { step, createdDayId }) => {
    if (step.kind === "update-event") return applyUpdateEventStep(current, step.fields);

    if (step.kind === "add-day") {
      const row = values.days[step.rowIndex];
      const day = {
        id: createdDayId,
        status: EVENT_DAY_STATUSES.ACTIVE,
        date: step.day.date,
        departureTime: row?.departureTime ?? step.day.departureTime,
        returnTime: row?.returnTime ?? step.day.returnTime,
      };

      return { ...current, days: [...current.days, day] };
    }

    if (step.kind === "update-day") {
      const days = current.days.map((day) => (day.id === step.dayId ? { ...day, ...step.times } : day));

      return { ...current, days };
    }

    return { ...current, days: current.days.filter((day) => day.id !== step.dayId) };
  }, baseline);
}
