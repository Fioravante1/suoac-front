import { countEventBuses, eventOccupancyOptions } from "@/entities/bus";
import { congregationListOptions } from "@/entities/congregation";
import { eventPassengerListOptions } from "@/entities/event-passenger";
import { useQuery, type PaginatedResponse } from "@/shared/api";
import { useAuthPermissions } from "@/shared/auth";
import { useIsPanelDesktop } from "@/shared/lib";

import { EVENT_TAB_IDS, type EventTabId } from "../event-tabs";

export type EventTabCounts = Partial<Record<EventTabId, number>>;

interface EventTabCountsOptions {
  /** Com a congregação fora do evento, a API recusa a lista de inscritos: o contador nem consulta. */
  isParticipating?: boolean;
}

function selectTotal<T>(response: PaginatedResponse<T>): number {
  return response.meta.total;
}

/**
 * Os contadores das abas, no lugar em que o `v3` os mostra: os inscritos no evento e as
 * congregações do circuito, pelo total da primeira página de cada lista. Inscrever alguém
 * invalida a lista de inscritos e atualiza o contador junto.
 *
 * Congregações conta as do circuito até existir a escolha de quem participa do evento (SUC-102).
 * Ônibus conta os do dia que tem mais, entre os dias ativos: cada dia tem a sua frota, e somar os
 * dias contaria o mesmo ônibus mais de uma vez. Só os papéis do circuito leem a ocupação.
 *
 * Enquanto carrega, depois de uma falha ou sem ônibus nenhum, o contador fica de fora, como o
 * desenho faz com contador vazio: um número que falhou não é motivo para derrubar a tela, então a
 * falha não sobe para o error boundary.
 */
export function useEventTabCounts(
  eventId: string,
  circuitId: string,
  { isParticipating = true }: EventTabCountsOptions = {},
): EventTabCounts {
  const { isCircuitUser } = useAuthPermissions();
  const isPanelDesktop = useIsPanelDesktop();
  const passengers = useQuery({
    ...eventPassengerListOptions(eventId, 1),
    enabled: isPanelDesktop && isParticipating && Boolean(eventId),
    select: selectTotal,
    throwOnError: false,
  });
  const congregations = useQuery({
    ...congregationListOptions(circuitId, 1),
    enabled: isPanelDesktop && isCircuitUser && Boolean(circuitId),
    select: selectTotal,
    throwOnError: false,
  });
  const buses = useQuery({
    ...eventOccupancyOptions(eventId),
    enabled: isPanelDesktop && isCircuitUser && Boolean(eventId),
    select: countEventBuses,
    throwOnError: false,
  });

  return {
    [EVENT_TAB_IDS.PASSENGERS]: passengers.data,
    [EVENT_TAB_IDS.CONGREGATIONS]: congregations.data,
    [EVENT_TAB_IDS.BUSES]: buses.data || undefined,
  };
}
