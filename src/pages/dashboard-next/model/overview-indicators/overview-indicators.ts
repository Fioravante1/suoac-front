import { calculateOccupancyPercentage, isCancelledDay, type EventOccupancy } from "@/entities/bus";
import { canEnrollPassengers, daysUntilEventDeadline, type Event } from "@/entities/event";
import { calcPercentage, formatCurrencyCompact, formatInteger, pluralize } from "@/shared/lib";

import { formatDeadlineDate } from "../deadline-date";
import type { OverviewCongregation } from "../event-overview";

/** Dias até o prazo em que ele vira pendência. Repetida na API (`REGISTRATION_DEADLINE_ALERT_DAYS`). */
export const DEADLINE_ALERT_DAYS = 7;

export interface DashboardStats {
  totalPassengers: number;
  /** Isentos não entram nos valores. */
  totalExpected: string;
  totalReceived: string;
}

export interface OverviewIndicator {
  label: string;
  value: string;
  detail: string;
  tone: "default" | "primary" | "attention" | "critical";
}

/** `congregations` pode faltar: a contagem vem de outra consulta, e a falha dela não esconde o total. */
export function getPassengersIndicator(
  stats: DashboardStats,
  congregations: readonly OverviewCongregation[] | undefined,
): OverviewIndicator {
  return {
    label: "Passageiros inscritos",
    value: formatInteger(stats.totalPassengers),
    detail: congregations ? describeParticipation(congregations) : "",
    tone: "default",
  };
}

function describeParticipation(congregations: readonly OverviewCongregation[]): string {
  const enrolled = congregations.filter(({ passengers }) => passengers > 0).length;

  return `${enrolled} de ${congregations.length} ${pluralize(congregations.length, "congregação", "congregações")}`;
}

/** A média dos dias que acontecem: o cancelado liberou as poltronas e não entra na conta. */
export function getOccupancyIndicator(occupancy: EventOccupancy): OverviewIndicator {
  const days = occupancy.days.filter((day) => !isCancelledDay(day));
  const occupied = days.reduce((total, day) => total + day.occupied, 0);
  const capacity = days.reduce((total, day) => total + day.capacity, 0);
  const label = "Ocupação média";

  if (capacity === 0) return { label, value: "—", detail: "Nenhum ônibus cadastrado", tone: "default" };

  const period = days.length === 1 ? "no dia" : `nos ${days.length} dias`;

  return {
    label,
    value: `${calculateOccupancyPercentage(occupied, capacity)}%`,
    detail: `${formatInteger(occupied)} de ${formatInteger(capacity)} lugares ${period}`,
    tone: "default",
  };
}

export function getReceivedIndicator({ totalExpected, totalReceived }: DashboardStats): OverviewIndicator {
  const expected = Number(totalExpected);
  const hasExpected = expected > 0;

  return {
    label: "Recebido",
    value: formatCurrencyCompact(totalReceived),
    detail: hasExpected
      ? `${getPaidPercentage(Number(totalReceived), expected)}% de ${formatCurrencyCompact(totalExpected)}`
      : "Nada a receber ainda",
    tone: "primary",
  };
}

/** Como a API arredonda no ranking: 100% só com tudo pago, e nunca 0% depois do primeiro pagamento. */
export function getPaidPercentage(received: number, expected: number): number {
  if (received <= 0) return 0;
  if (received >= expected) return 100;

  return Math.min(99, Math.max(1, calcPercentage(received, expected)));
}

/**
 * Quanto falta para as inscrições encerrarem, ou o dia em que encerraram. Passado o prazo, o evento
 * pode seguir aberto por até uma hora, até a API encerrá-lo: já conta como encerrado.
 */
export function getDeadlineIndicator(
  event: Pick<Event, "status" | "registrationDeadline" | "registrationClosedAt">,
  today: string,
): OverviewIndicator {
  const daysLeft = daysUntilEventDeadline(event.registrationDeadline, today);

  if (!canEnrollPassengers(event.status) || daysLeft < 0) {
    return {
      label: "Inscrições",
      value: "Encerradas",
      detail: formatDeadlineDate(event.registrationClosedAt ?? event.registrationDeadline),
      tone: "default",
    };
  }

  return {
    label: "Inscrições encerram",
    value: daysLeft === 0 ? "Hoje" : `${daysLeft} ${pluralize(daysLeft, "dia")}`,
    detail: formatDeadlineDate(event.registrationDeadline),
    tone: daysLeft <= DEADLINE_ALERT_DAYS ? "attention" : "default",
  };
}
