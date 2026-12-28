import {
  canEnrollPassengers,
  daysUntilEventDeadline,
  getActiveEventDays,
  toEventCalendarDate,
  type Event,
} from "@/entities/event";
import { diffInCalendarDays } from "@/shared/lib";

import { describeDaysRemaining } from "../day-text";
import { formatDeadlineDate, formatDeadlineWeekday } from "../deadline-date";
import { DEADLINE_ALERT_DAYS } from "../overview-indicators";

export interface EventDeadline {
  id: "registration" | "payment" | "boarding";
  title: string;
  detail: string;
  /** Data de calendário do marco: "2026-10-12". */
  date: string;
  tone: "attention" | "muted" | "primary";
}

/** Os marcos do evento, na ordem do desenho: inscrições, pagamentos e o primeiro embarque. */
export function getEventDeadlines(event: Event, today: string): EventDeadline[] {
  return [getRegistrationDeadline(event, today), getPaymentDeadline(event, today), ...getFirstBoarding(event, today)];
}

/** Passado o prazo, o evento pode seguir aberto por até uma hora: já conta como encerrado. */
function getRegistrationDeadline(event: Event, today: string): EventDeadline {
  const daysLeft = daysUntilEventDeadline(event.registrationDeadline, today);

  if (!canEnrollPassengers(event.status) || daysLeft < 0) {
    const closedAt = event.registrationClosedAt ?? event.registrationDeadline;

    return {
      id: "registration",
      title: "Inscrições encerradas",
      detail: formatDeadlineDate(closedAt),
      date: toEventCalendarDate(closedAt),
      tone: "muted",
    };
  }

  return {
    id: "registration",
    title: "Inscrições encerram",
    detail: describeDaysRemaining(daysLeft),
    date: toEventCalendarDate(event.registrationDeadline),
    tone: daysLeft <= DEADLINE_ALERT_DAYS ? "attention" : "muted",
  };
}

function getPaymentDeadline(event: Event, today: string): EventDeadline {
  const daysLeft = daysUntilEventDeadline(event.paymentDeadline, today);
  const isOver = daysLeft < 0;

  return {
    id: "payment",
    title: isOver ? "Pagamentos encerrados" : "Pagamentos até",
    detail: isOver ? formatDeadlineDate(event.paymentDeadline) : describeDaysRemaining(daysLeft),
    date: toEventCalendarDate(event.paymentDeadline),
    tone: !isOver && daysLeft <= DEADLINE_ALERT_DAYS ? "attention" : "muted",
  };
}

/** O dia do evento é uma data pura, sem fuso. Dia cancelado não tem embarque. */
function getFirstBoarding(event: Event, today: string): EventDeadline[] {
  const [firstDay] = getActiveEventDays(event.days ?? []);

  if (!firstDay) return [];

  const isPast = diffInCalendarDays(today, firstDay.date) < 0;

  return [
    {
      id: "boarding",
      title: "Primeiro embarque",
      detail: `${formatDeadlineWeekday(firstDay.date)}, saída ${firstDay.departureTime}`,
      date: firstDay.date.slice(0, 10),
      tone: isPast ? "muted" : "primary",
    },
  ];
}
