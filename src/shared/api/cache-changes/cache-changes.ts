import type { QueryClient, QueryKey } from "@tanstack/react-query";

import { queryKeys } from "../query-client";

/*
 * Uma função por mudança de negócio, com tudo o que ela deixa velho. Consulta nova que mostra um destes
 * dados entra aqui, e todas as telas que fazem a mudança passam a atualizá-la.
 */

const SELECTED_EVENT_SEGMENT = queryKeys.events.selected("")[2];

function invalidateKeys(queryClient: QueryClient, keys: readonly QueryKey[]): void {
  keys.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }));
}

/**
 * Os eventos, menos a seleção: recarregá-la escolheria o evento de novo e, sem escolha salva, cairia no
 * evento atual do circuito, que prefere um aberto ao que acabou de mudar.
 */
function invalidateEventsKeepingSelection(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({
    queryKey: queryKeys.events.all,
    predicate: (query) => query.queryKey[2] !== SELECTED_EVENT_SEGMENT,
  });
}

/** Inscrição feita, removida ou com outros dias. Inscrever alguém novo também o cadastra. */
export function invalidateEnrollmentChanged(queryClient: QueryClient, eventId: string): void {
  invalidateKeys(queryClient, [
    queryKeys.eventPassengers.all,
    queryKeys.events.detail(eventId),
    queryKeys.passengers.all,
    queryKeys.dashboard.all,
    queryKeys.financialSummary.all,
    // A inscrição ocupa e libera poltrona.
    queryKeys.buses.all,
  ]);
}

interface PaymentChange {
  eventId: string;
  eventPassengerId: string;
}

/** Pagamento registrado ou removido. */
export function invalidatePaymentChanged(queryClient: QueryClient, { eventId, eventPassengerId }: PaymentChange): void {
  invalidateKeys(queryClient, [
    queryKeys.payments.list(eventPassengerId),
    queryKeys.eventPassengers.all,
    queryKeys.events.detail(eventId),
    queryKeys.dashboard.all,
    queryKeys.financialSummary.all,
    // O embarque do ônibus pinta cada poltrona pelo status do pagamento.
    queryKeys.buses.all,
  ]);
}

/** Devolução registrada ou estornada. */
export function invalidateRefundChanged(queryClient: QueryClient): void {
  invalidateKeys(queryClient, [queryKeys.refunds.all, queryKeys.dashboard.all]);
}

/** Ônibus cadastrados: os inscritos sem lugar podem ganhar poltrona. */
export function invalidateBusesAdded(queryClient: QueryClient): void {
  invalidateKeys(queryClient, [queryKeys.buses.all, queryKeys.eventPassengers.all, queryKeys.dashboard.all]);
}

/**
 * Troca de poltrona aceita ou recusada: na recusa, a planta da tela ficou velha. Devolve a recarga das
 * plantas, para quem precisa esperar por ela.
 */
export function invalidateSeatMoved(queryClient: QueryClient, { moved }: { moved: boolean }): Promise<void> {
  if (moved) invalidateKeys(queryClient, [queryKeys.eventPassengers.all, queryKeys.dashboard.all]);

  return queryClient.invalidateQueries({ queryKey: queryKeys.buses.all });
}

/** Evento publicado, encerrado ou reaberto. */
export function invalidateEventStatusChanged(queryClient: QueryClient): void {
  invalidateEventsKeepingSelection(queryClient);
  invalidateKeys(queryClient, [queryKeys.dashboard.all]);
}

/**
 * Evento criado, editado, cancelado ou excluído, e os dias dele. Só a exclusão recarrega a seleção: o
 * evento escolhido deixou de existir.
 */
export function invalidateEventChanged(queryClient: QueryClient, { deleted = false } = {}): void {
  if (deleted) invalidateKeys(queryClient, [queryKeys.events.all]);
  if (!deleted) invalidateEventsKeepingSelection(queryClient);

  invalidateKeys(queryClient, [
    queryKeys.eventDays.all,
    // Dias, horários e cancelamentos aparecem na ocupação, e cancelar libera as poltronas.
    queryKeys.buses.all,
    queryKeys.congregations.all,
    queryKeys.financialSummary.all,
    queryKeys.dashboard.all,
  ]);
}

interface CongregationListChange {
  eventId: string;
  congregationId: string;
}

/** Lista da congregação finalizada ou reaberta. */
export function invalidateCongregationListStatusChanged(
  queryClient: QueryClient,
  { eventId, congregationId }: CongregationListChange,
): void {
  invalidateKeys(queryClient, [
    queryKeys.congregations.eventStatus(eventId, congregationId),
    queryKeys.congregations.eventStatuses(eventId),
  ]);
  invalidateEventsKeepingSelection(queryClient);
  invalidateKeys(queryClient, [queryKeys.dashboard.all]);
}

/** Congregação cadastrada ou excluída: o ranking e as pendências do painel listam as do circuito. */
export function invalidateCongregationCreatedOrDeleted(queryClient: QueryClient): void {
  invalidateKeys(queryClient, [queryKeys.congregations.all, queryKeys.dashboard.all]);
}

/** Congregação editada: a lista de quem está sem poltrona mostra o nome dela. */
export function invalidateCongregationUpdated(queryClient: QueryClient): void {
  invalidateCongregationCreatedOrDeleted(queryClient);
  invalidateKeys(queryClient, [queryKeys.buses.all]);
}

/** Passageiro cadastrado ou excluído. Só se exclui quem não tem inscrição. */
export function invalidatePassengerCreatedOrDeleted(queryClient: QueryClient): void {
  invalidateKeys(queryClient, [queryKeys.passengers.all]);
}

/** Passageiro editado: a ocupação e o painel mostram o nome do cadastro. */
export function invalidatePassengerUpdated(queryClient: QueryClient): void {
  invalidateKeys(queryClient, [queryKeys.passengers.all, queryKeys.buses.all, queryKeys.dashboard.all]);
}

/** Assistente convidado ou removido, e o convite reenviado ou cancelado. */
export function invalidateCongregationTeamChanged(queryClient: QueryClient): void {
  invalidateKeys(queryClient, [queryKeys.congregationTeam.all]);
}
