import type { CongregationListStatus } from "@/entities/congregation";

/** As pendências que a API calcula. O texto e a ação de cada uma são do front. */
export const OVERVIEW_ALERT_TYPES = {
  PASSENGERS_WITHOUT_SEAT: "PASSENGERS_WITHOUT_SEAT",
  DAY_CAPACITY: "DAY_CAPACITY",
  CONGREGATION_WITHOUT_PASSENGERS: "CONGREGATION_WITHOUT_PASSENGERS",
  REGISTRATION_DEADLINE: "REGISTRATION_DEADLINE",
  LOWEST_PAYMENT: "LOWEST_PAYMENT",
  PENDING_PAYMENTS: "PENDING_PAYMENTS",
} as const;

export const OVERVIEW_ALERT_SEVERITIES = {
  CRITICAL: "critical",
  WARNING: "warning",
} as const;

export type OverviewAlertSeverity = (typeof OVERVIEW_ALERT_SEVERITIES)[keyof typeof OVERVIEW_ALERT_SEVERITIES];

export interface OverviewCongregation {
  id: string;
  name: string;
  passengers: number;
  /** Inteiro de 0 a 100; `null` sem inscritos ou sem valor a receber. */
  paidPercentage: number | null;
  listStatus: CongregationListStatus;
}

interface OverviewAlertBase {
  severity: OverviewAlertSeverity;
}

export interface PassengersWithoutSeatAlert extends OverviewAlertBase {
  type: typeof OVERVIEW_ALERT_TYPES.PASSENGERS_WITHOUT_SEAT;
  eventDayId: string;
  dayLabel: string;
  withoutSeat: number;
}

export interface DayCapacityAlert extends OverviewAlertBase {
  type: typeof OVERVIEW_ALERT_TYPES.DAY_CAPACITY;
  eventDayId: string;
  dayLabel: string;
  occupied: number;
  capacity: number;
  free: number;
  percentage: number;
}

export interface CongregationWithoutPassengersAlert extends OverviewAlertBase {
  type: typeof OVERVIEW_ALERT_TYPES.CONGREGATION_WITHOUT_PASSENGERS;
  count: number;
  congregations: { congregationId: string; name: string }[];
}

export interface RegistrationDeadlineAlert extends OverviewAlertBase {
  type: typeof OVERVIEW_ALERT_TYPES.REGISTRATION_DEADLINE;
  registrationDeadline: string;
  /** Dias de calendário em São Paulo; `0` no último dia. */
  daysRemaining: number;
  pendingListsCount: number;
}

export interface LowestPaymentAlert extends OverviewAlertBase {
  type: typeof OVERVIEW_ALERT_TYPES.LOWEST_PAYMENT;
  congregationId: string;
  name: string;
  paidPercentage: number;
  pendingAmount: string;
}

export interface PendingPaymentsAlert extends OverviewAlertBase {
  type: typeof OVERVIEW_ALERT_TYPES.PENDING_PAYMENTS;
  count: number;
  amount: string;
}

export type OverviewAlert =
  | PassengersWithoutSeatAlert
  | DayCapacityAlert
  | CongregationWithoutPassengersAlert
  | RegistrationDeadlineAlert
  | LowestPaymentAlert
  | PendingPaymentsAlert;

export interface EventOverview {
  /** Maior percentual pago primeiro; sem percentual no fim. */
  congregations: OverviewCongregation[];
  /** Na ordem em que o desenho as mostra. */
  alerts: OverviewAlert[];
}
