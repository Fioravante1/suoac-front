import { PAYMENT_STATUSES, type PaymentStatus } from "@/entities/event-passenger";

/** A ordem da legenda: do que está resolvido ao que falta, com o isento no fim. */
export const PAYMENT_LEGEND: readonly PaymentStatus[] = [
  PAYMENT_STATUSES.PAID,
  PAYMENT_STATUSES.PARTIAL,
  PAYMENT_STATUSES.PENDING,
  PAYMENT_STATUSES.EXEMPT,
];

/** Quem ainda deve alguma parte da passagem. */
export function isPaymentOpen(status: PaymentStatus): boolean {
  return status === PAYMENT_STATUSES.PENDING || status === PAYMENT_STATUSES.PARTIAL;
}
