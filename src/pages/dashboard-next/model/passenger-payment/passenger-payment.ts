import { PAYMENT_STATUSES } from "@/entities/event-passenger";
import { formatCurrencyCompact, subtractCurrency } from "@/shared/lib";

import type { CongregationPassenger } from "../congregation-dashboard";

/** "R$ 120" de quem pagou, "R$ 40 em aberto" de quem deve, e nada de quem não tem o que pagar. */
export function describePassengerPayment({
  paymentStatus,
  totalAmount,
  paidAmount,
}: Pick<CongregationPassenger, "paymentStatus" | "totalAmount" | "paidAmount">): string {
  if (paymentStatus === PAYMENT_STATUSES.EXEMPT) return "";
  if (paymentStatus === PAYMENT_STATUSES.PAID) return formatCurrencyCompact(totalAmount);

  const pending = subtractCurrency(totalAmount, paidAmount);

  return pending > 0 ? `${formatCurrencyCompact(pending)} em aberto` : "";
}
