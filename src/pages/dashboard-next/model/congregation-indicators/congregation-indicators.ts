import { formatCurrencyCompact, formatInteger, formatWeekdayShort, pluralize, subtractCurrency } from "@/shared/lib";

import type { CongregationDashboard, CongregationDashboardDay } from "../congregation-dashboard";
import { describeOnWeekday } from "../day-text";
import { getPaidPercentage, type OverviewIndicator } from "../overview-indicators";

/** O dia não se separa do número quando a linha quebra no celular. */
const NO_BREAK_SPACE = "\u00a0";

export function getCongregationPassengersIndicator({
  totalPassengers,
  days,
}: CongregationDashboard): OverviewIndicator {
  return {
    label: "Inscritos",
    value: formatInteger(totalPassengers),
    detail: totalPassengers > 0 ? describePassengersByDay(days) : "Ninguém inscrito ainda",
    tone: "default",
  };
}

/** "Sex 62 · Sáb 64 · Dom 51"; com um dia só, o total já diz tudo. */
function describePassengersByDay(days: readonly CongregationDashboardDay[]): string {
  if (days.length < 2) return "";

  return days
    .flatMap(({ date, passengers }) =>
      passengers === null ? [] : `${formatWeekdayShort(date)}${NO_BREAK_SPACE}${formatInteger(passengers)}`,
    )
    .join(" · ");
}

/** Quanto do valor das inscrições já está quitado. O que alguém pagou a mais não conta pelos outros. */
export function getCongregationPaidIndicator({
  totalExpected,
  totalOutstanding,
}: CongregationDashboard): OverviewIndicator {
  const expected = Number(totalExpected);
  const settled = subtractCurrency(totalExpected, totalOutstanding);

  if (expected <= 0) return { label: "Pago", value: "—", detail: "Nada a receber ainda", tone: "default" };

  return {
    label: "Pago",
    value: `${getPaidPercentage(settled, expected)}%`,
    detail: `${formatCurrencyCompact(settled)} de ${formatCurrencyCompact(totalExpected)}`,
    tone: "primary",
  };
}

/** Quem se inscreveu sem valor a pagar também fica pendente na API, mas não deve nada. */
export function getCongregationPendingIndicator({
  totalOutstanding,
  pendingPassengers,
}: CongregationDashboard): OverviewIndicator {
  if (Number(totalOutstanding) <= 0) {
    return { label: "Em aberto", value: "0", detail: "Nenhum valor em aberto", tone: "default" };
  }

  return {
    label: "Em aberto",
    value: formatInteger(pendingPassengers),
    detail: `${pluralize(pendingPassengers, "pessoa")} · ${formatCurrencyCompact(totalOutstanding)}`,
    tone: "critical",
  };
}

/**
 * O dia com menos lugares, que é o que limita novas inscrições. Dia sem ônibus não entra: não ter
 * ônibus é diferente de estar lotado. Fora do desktop, o rótulo não cabe com "no circuito", que
 * passa para a linha de apoio.
 */
export function getFreeSeatsIndicator({ days }: CongregationDashboard, isDesktop: boolean): OverviewIndicator {
  const label = isDesktop ? "Lugares livres no circuito" : "Lugares livres";
  const [tightest] = days
    .flatMap(({ date, freeSeats }) => (freeSeats === null ? [] : { date, freeSeats }))
    .sort((a, b) => a.freeSeats - b.freeSeats);

  if (!tightest) return { label, value: "—", detail: "Nenhum ônibus cadastrado", tone: "default" };

  return {
    label,
    value: formatInteger(tightest.freeSeats),
    detail: `${describeOnWeekday(tightest.date)}${isDesktop ? "" : ", no circuito"}`,
    tone: "attention",
  };
}
