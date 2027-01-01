import "server-only";

import { z } from "zod";

import { isEventVisibleTo, toEventViewer, type Event, type EventViewer } from "@/entities/event";
import { fetchCurrentEvent } from "@/entities/event/api/current-event-query";
import { fetchEvent } from "@/entities/event/api/event-detail-query/event-detail-query";
import { HttpError } from "@/shared/api/http-client";
import { createReadHandler } from "@/shared/api/read-handler";
import { PASSWORD_CHANGE_REQUIRED_MESSAGE } from "@/shared/auth/constants";
import type { SessionUser } from "@/shared/auth/session";

import { clearSelectedEventId, readSelectedEventId } from "../selected-event-cookie";

/**
 * Respostas que dizem que a escolha guardada deixou de valer: id inválido (`400`),
 * evento de outro circuito (`403`), evento apagado ou rascunho escondido do papel
 * (`404`). Qualquer outra falha é falha de verdade e sobe para a tela.
 */
const STALE_SELECTION_STATUSES: readonly number[] = [400, 403, 404];

/**
 * O `403` da troca de senha obrigatória vale para qualquer rota e não diz nada sobre
 * o evento: a escolha fica guardada para depois da troca.
 */
function isStaleSelectionError(error: unknown): boolean {
  if (!(error instanceof HttpError)) return false;
  if (error.message === PASSWORD_CHANGE_REQUIRED_MESSAGE) return false;

  return STALE_SELECTION_STATUSES.includes(error.status);
}

async function findSelectableEvent(eventId: string, viewer: EventViewer): Promise<Event | null> {
  try {
    const event = await fetchEvent(eventId);

    return isEventVisibleTo(event, viewer) ? event : null;
  } catch (error) {
    if (isStaleSelectionError(error)) return null;

    throw error;
  }
}

/**
 * O evento em que o shell novo abre: o escolhido pelo usuário, guardado no cookie,
 * enquanto ainda for visível para ele; senão, o evento atual do circuito pela regra
 * do evento padrão (SUC-120). `null` quando o circuito não tem evento atual.
 *
 * Roda num Route Handler, e não durante a renderização do layout, porque a renovação do access
 * token e a limpeza da escolha gravam cookie, o que o Next só permite em Server Action e Route
 * Handler. O circuito e o papel saem da sessão, nunca do navegador.
 */
export async function fetchSelectedEvent(session: SessionUser): Promise<Event | null> {
  const viewer = toEventViewer(session);
  const selectedEventId = await readSelectedEventId(session.id);
  const selectedEvent = selectedEventId ? await findSelectableEvent(selectedEventId, viewer) : null;

  if (selectedEvent) return selectedEvent;

  // A escolha deixou de valer: apagar evita repetir a consulta perdida a cada visita.
  if (selectedEventId) await clearSelectedEventId();

  const currentEvent = await fetchCurrentEvent(session.circuitId);

  return currentEvent && isEventVisibleTo(currentEvent, viewer) ? currentEvent : null;
}

export const selectedEventHandler = createReadHandler(z.object({}), (_params, session) => fetchSelectedEvent(session));
