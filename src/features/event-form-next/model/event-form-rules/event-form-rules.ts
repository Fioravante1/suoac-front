import {
  EVENT_STATUSES,
  EVENT_TYPES,
  EVENT_DAY_STATUSES,
  canCancelEventDay,
  canCancelEventStatus,
  canDeleteEventStatus,
  canUpdateEventDayTimes,
  isEventFieldCoordinatorOnly,
  isEventFieldEditable,
  type EventStatus,
  type EventType,
  type EventUpdateField,
} from "@/entities/event";

import { getMaxEventDays, type EventFormDayValues } from "../event-form-schema";

/**
 * Em que situação o formulário abre: criando (nada salvo, tudo livre) ou editando um evento
 * naquele status, por quem é o Coordenador do arranjo de ônibus no circuito ou o assistente.
 */
export type EventFormAccess =
  | { mode: "create"; isCoordinator: boolean }
  | { mode: "edit"; status: EventStatus; isCoordinator: boolean };

export type FieldLock = "status" | "coordinator";

/** O que o formulário diz de um campo travado, no lugar do texto genérico da API. */
export const FIELD_LOCK_HINTS: Readonly<Record<FieldLock, string>> = {
  status: "Não dá mais para alterar com o evento neste status.",
  coordinator: "Só o Coordenador do arranjo de ônibus no circuito altera este prazo.",
};

/**
 * Por que um campo está travado, ou `null` quando se edita. Na edição valem os campos do status
 * (`EVENT_EDITABLE_FIELDS_BY_STATUS`) e, em evento aberto, os prazos só do coordenador: o
 * assistente os vê travados em vez de tomar `403` ao salvar.
 */
export function getFieldLock(access: EventFormAccess, field: EventUpdateField): FieldLock | null {
  if (access.mode === "create") return null;
  if (!isEventFieldEditable(access.status, field)) return "status";
  if (isEventFieldCoordinatorOnly(access.status, field) && !access.isCoordinator) return "coordinator";

  return null;
}

function isStructureOpen(access: EventFormAccess): boolean {
  if (access.mode === "create") return true;

  return access.status === EVENT_STATUSES.DRAFT || access.status === EVENT_STATUSES.OPEN;
}

/** Acrescentar um dia: antes de salvar, em rascunho e em evento aberto, até o teto do tipo. */
export function canAddDay(access: EventFormAccess, type: EventType, days: readonly EventFormDayValues[]): boolean {
  if (!isStructureOpen(access)) return false;
  if (days.length >= getMaxEventDays(type)) return false;

  const hasActiveDay = days.some((day) => day.status === EVENT_DAY_STATUSES.ACTIVE);

  return type !== EVENT_TYPES.ASSEMBLY || !hasActiveDay;
}

/**
 * Tirar um dia da lista. O que ainda não foi salvo sai sempre (sobrando outro dia); o dia salvo
 * só sai em rascunho, como a API (`DELETE /event-days/:id`). Em evento aberto o dia salvo se
 * cancela, não se remove.
 */
export function canRemoveDay(access: EventFormAccess, day: EventFormDayValues, dayCount: number): boolean {
  if (dayCount <= 1) return false;
  if (!day.id) return isStructureOpen(access);

  return access.mode === "edit" && access.status === EVENT_STATUSES.DRAFT && day.status === EVENT_DAY_STATUSES.ACTIVE;
}

/** Os horários do dia: livres antes de salvar; salvo, só em dia ativo de rascunho ou evento aberto. */
export function canEditDayTimes(access: EventFormAccess, day: EventFormDayValues): boolean {
  if (access.mode === "create" || !day.id) return true;

  return canUpdateEventDayTimes(access.status, day.status);
}

/** A data só se escolhe no dia novo: a API não altera a data de um dia salvo. */
export function canEditDayDate(day: EventFormDayValues): boolean {
  return !day.id;
}

/** Cancelar um dia salvo: evento aberto e só o Coordenador do arranjo de ônibus no circuito. */
export function canCancelDay(access: EventFormAccess, day: EventFormDayValues): boolean {
  if (access.mode === "create" || !day.id || !access.isCoordinator) return false;

  return canCancelEventDay(access.status, day.status);
}

/** Excluir o rascunho, para o coordenador e o assistente do circuito. */
export function canDeleteDraft(access: EventFormAccess): boolean {
  return access.mode === "edit" && canDeleteEventStatus(access.status);
}

/** Cancelar o evento aberto, só para o Coordenador do arranjo de ônibus no circuito. */
export function canCancelEvent(access: EventFormAccess): boolean {
  return access.mode === "edit" && access.isCoordinator && canCancelEventStatus(access.status);
}

/** A zona de risco da edição: excluir o rascunho ou cancelar o evento aberto; nenhuma nos outros status. */
export function getRiskZoneKind(access: EventFormAccess): "delete" | "cancel" | null {
  if (canDeleteDraft(access)) return "delete";
  if (canCancelEvent(access)) return "cancel";

  return null;
}
