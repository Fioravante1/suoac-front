import { isCancelledDay, type EventDayOccupancy, type EventOccupancy } from "@/entities/bus";
import type { EventDayInEvent } from "@/entities/event";
import { routes } from "@/shared/config";
import { formatCurrencyCompact, formatInteger, formatWeekday, pluralize } from "@/shared/lib";

import { formatDeadlineDate } from "../deadline-date";
import {
  OVERVIEW_ALERT_SEVERITIES,
  OVERVIEW_ALERT_TYPES,
  type CongregationWithoutPassengersAlert,
  type DayCapacityAlert,
  type EventOverview,
  type OverviewAlert,
  type OverviewAlertSeverity,
  type PassengersWithoutSeatAlert,
  type RegistrationDeadlineAlert,
} from "../event-overview";

/** Nomes de congregação escritos por extenso; as demais viram contagem. */
const MAX_LISTED_NAMES = 3;

export type AttentionAction =
  /** Sem `dayId`, o cadastro abre com todos os dias marcados. */
  | { kind: "add-bus"; label: string; dayId?: string }
  | { kind: "show-without-seat"; label: string; day: EventDayOccupancy }
  | { kind: "link"; label: string; href: string }
  | { kind: "coming-soon"; label: string };

export interface AttentionItem {
  id: string;
  severity: OverviewAlertSeverity;
  title: string;
  description: string;
  actions: AttentionAction[];
}

interface AttentionInput {
  overview: EventOverview;
  /** Detalha os ônibus do dia. Pode faltar: a pendência aparece mesmo com a ocupação fora do ar. */
  occupancy: EventOccupancy | undefined;
  eventDays: readonly EventDayInEvent[];
  canAddBus: boolean;
}

/** As pendências da API com o texto e a ação de cada uma, na ordem em que ela as manda. */
export function buildAttentionItems({ overview, occupancy, eventDays, canAddBus }: AttentionInput): AttentionItem[] {
  const waitingAlerts = overview.alerts.filter(isWithoutSeatAlert);
  const waitingDayIds = waitingAlerts.map(({ eventDayId }) => eventDayId);
  const isWithoutBuses = waitingAlerts.length > 0 && hasNoBuses(occupancy);

  const items = overview.alerts
    // Sem ônibus em dia nenhum, os avisos de cada dia viram um só.
    .filter((alert) => !(isWithoutBuses && isWithoutSeatAlert(alert)))
    // Lotação e gente sem poltrona no mesmo dia são o mesmo problema, com a mesma ação.
    .filter((alert) => alert.type !== OVERVIEW_ALERT_TYPES.DAY_CAPACITY || !waitingDayIds.includes(alert.eventDayId))
    .map((alert) => toItem(alert, { occupancy, eventDays, canAddBus }));

  if (!isWithoutBuses) return items;

  return [buildWithoutBusesItem(overview, occupancy, canAddBus), ...items];
}

function isWithoutSeatAlert(alert: OverviewAlert): alert is PassengersWithoutSeatAlert {
  return alert.type === OVERVIEW_ALERT_TYPES.PASSENGERS_WITHOUT_SEAT;
}

function hasNoBuses(occupancy: EventOccupancy | undefined): boolean {
  if (!occupancy) return false;

  return occupancy.days.filter((day) => !isCancelledDay(day)).every(({ buses }) => buses.length === 0);
}

type ItemContext = Pick<AttentionInput, "occupancy" | "eventDays" | "canAddBus">;

function toItem(alert: OverviewAlert, context: ItemContext): AttentionItem {
  switch (alert.type) {
    case OVERVIEW_ALERT_TYPES.PASSENGERS_WITHOUT_SEAT:
      return buildWithoutSeatItem(alert, context);
    case OVERVIEW_ALERT_TYPES.DAY_CAPACITY:
      return buildCapacityItem(alert, context);
    case OVERVIEW_ALERT_TYPES.CONGREGATION_WITHOUT_PASSENGERS:
      return buildWithoutPassengersItem(alert);
    case OVERVIEW_ALERT_TYPES.REGISTRATION_DEADLINE:
      return buildDeadlineItem(alert);
    case OVERVIEW_ALERT_TYPES.LOWEST_PAYMENT:
      return {
        id: alert.type,
        severity: alert.severity,
        title: `${alert.name} com ${alert.paidPercentage}% pago`,
        description: "Menor percentual de pagamento do circuito.",
        actions: [{ kind: "link", label: "Ver congregação", href: routes.congregations }],
      };
    case OVERVIEW_ALERT_TYPES.PENDING_PAYMENTS:
      return {
        id: alert.type,
        severity: alert.severity,
        title: `${formatInteger(alert.count)} ${pluralize(alert.count, "pagamento pendente", "pagamentos pendentes")}`,
        description: `${formatCurrencyCompact(alert.amount)} sem nenhum pagamento.`,
        actions: [{ kind: "link", label: "Ver pendentes", href: routes.financial }],
      };
  }
}

function buildAddBusActions(canAddBus: boolean, dayId?: string): AttentionAction[] {
  return canAddBus ? [{ kind: "add-bus", label: "Adicionar ônibus", dayId }] : [];
}

function buildWithoutBusesItem(
  { congregations }: EventOverview,
  occupancy: EventOccupancy | undefined,
  canAddBus: boolean,
): AttentionItem {
  // Com um dia cancelado, o total de inscritos inclui quem só ia nele e já não precisa de poltrona.
  const hasCancelledDay = occupancy?.days.some(isCancelledDay) ?? false;
  const passengers = congregations.reduce((total, congregation) => total + congregation.passengers, 0);
  const counted = `${formatInteger(passengers)} ${pluralize(passengers, "passageiro inscrito ainda está", "passageiros inscritos ainda estão")} sem poltrona.`;

  return {
    id: "WITHOUT_BUSES",
    severity: OVERVIEW_ALERT_SEVERITIES.CRITICAL,
    title: "Nenhum ônibus cadastrado",
    description: hasCancelledDay ? "Os passageiros inscritos ainda estão sem poltrona." : counted,
    actions: buildAddBusActions(canAddBus),
  };
}

function buildWithoutSeatItem(
  { type, severity, eventDayId, dayLabel, withoutSeat }: PassengersWithoutSeatAlert,
  { occupancy, eventDays, canAddBus }: ItemContext,
): AttentionItem {
  const day = occupancy?.days.find(({ id }) => id === eventDayId);
  const actions = buildAddBusActions(canAddBus, eventDayId);

  if (day && day.buses.length > 0) actions.push({ kind: "show-without-seat", label: "Ver passageiros", day });

  return {
    id: `${type}-${eventDayId}`,
    severity,
    title: `${formatInteger(withoutSeat)} ${pluralize(withoutSeat, "passageiro", "passageiros")} sem poltrona ${describeOnDay(eventDayId, dayLabel, eventDays)}`,
    description: describeFleet(day),
    actions,
  };
}

function describeFleet(day: EventDayOccupancy | undefined): string {
  if (!day) return "Os lugares deste dia não bastam para todos.";
  if (day.buses.length === 0) return "Nenhum ônibus cadastrado neste dia.";
  if (day.free > 0) return `Ainda há ${describeSeats(day.free, "livre")} nos ônibus do dia.`;
  if (day.buses.length === 1) return "O único ônibus do dia está lotado.";

  return `Os ${day.buses.length} ônibus do dia estão lotados.`;
}

function describeSeats(count: number, adjective = ""): string {
  const plural = adjective && `${adjective}s`;
  const words = count === 1 ? ["lugar", adjective] : ["lugares", plural];

  return [formatInteger(count), ...words].filter(Boolean).join(" ");
}

function buildCapacityItem(
  { type, severity, eventDayId, dayLabel, free, capacity, percentage }: DayCapacityAlert,
  { eventDays, canAddBus }: ItemContext,
): AttentionItem {
  const remaining =
    free === 0
      ? "Não há mais lugares livres."
      : `${pluralize(free, "Resta", "Restam")} ${describeSeats(free)} de ${formatInteger(capacity)}.`;
  const isCritical = severity === OVERVIEW_ALERT_SEVERITIES.CRITICAL;
  const suggestion = isCritical && canAddBus ? "Considere mais um ônibus." : "";

  return {
    id: `${type}-${eventDayId}`,
    severity,
    title: `${capitalize(getDayName(eventDayId, eventDays) ?? dayLabel)} com ${percentage}% da capacidade`,
    description: [remaining, suggestion].filter(Boolean).join(" "),
    actions: buildAddBusActions(canAddBus, eventDayId),
  };
}

function buildWithoutPassengersItem({
  type,
  severity,
  count,
  congregations,
}: CongregationWithoutPassengersAlert): AttentionItem {
  const names = congregations.map(({ name }) => name);
  const isSingle = count === 1;

  return {
    id: type,
    severity,
    title: isSingle ? `${names[0]} sem inscritos` : `${formatInteger(count)} congregações sem inscritos`,
    description: isSingle ? "Nenhum passageiro cadastrado até agora." : `${joinNames(names)}.`,
    // Lembrar os coordenadores é do SUC-13.
    actions: [{ kind: "coming-soon", label: "Enviar lembrete" }],
  };
}

/** "Cidade Alta e Joaquim Egídio", ou "Cidade Alta, Joaquim Egídio, Centro e mais 4". */
function joinNames(names: string[]): string {
  const listed = names.slice(0, MAX_LISTED_NAMES);
  const hidden = names.length - listed.length;
  const parts = hidden > 0 ? [...listed, `mais ${hidden}`] : listed;

  return [parts.slice(0, -1).join(", "), parts.at(-1)].filter(Boolean).join(" e ");
}

function buildDeadlineItem({
  type,
  severity,
  registrationDeadline,
  daysRemaining,
  pendingListsCount,
}: RegistrationDeadlineAlert): AttentionItem {
  const hasPendingLists = pendingListsCount > 0;
  const lists = hasPendingLists
    ? `${formatInteger(pendingListsCount)} ${pluralize(pendingListsCount, "congregação ainda não finalizou", "congregações ainda não finalizaram")}.`
    : "Todas as congregações já finalizaram.";

  return {
    id: type,
    severity,
    title: `Inscrições encerram ${describeDaysRemaining(daysRemaining)}`,
    description: `${formatDeadlineDate(registrationDeadline)}. ${lists}`,
    actions: hasPendingLists ? [{ kind: "link", label: "Ver pendentes", href: routes.congregations }] : [],
  };
}

function describeDaysRemaining(days: number): string {
  if (days === 0) return "hoje";
  if (days === 1) return "amanhã";

  return `em ${days} dias`;
}

/** "sexta-feira", pela data do dia no evento selecionado. */
function getDayName(eventDayId: string, eventDays: readonly EventDayInEvent[]): string | null {
  const day = eventDays.find(({ id }) => id === eventDayId);

  return day ? formatWeekday(day.date) : null;
}

/** "no domingo", "na sexta-feira" ou, sem a data, o nome que o dia tem na API. */
function describeOnDay(eventDayId: string, dayLabel: string, eventDays: readonly EventDayInEvent[]): string {
  const name = getDayName(eventDayId, eventDays);

  if (!name) return `em ${dayLabel}`;

  return `${name.endsWith("-feira") ? "na" : "no"} ${name}`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
