import { expect, it } from "vitest";

import { PAYMENT_STATUSES, type PaymentStatus } from "@/entities/event-passenger";

import { describePassengerPayment } from "./passenger-payment";

const { PAID, PARTIAL, PENDING, EXEMPT } = PAYMENT_STATUSES;

it.each<[PaymentStatus, string, string, string]>([
  [PAID, "120.00", "120.00", "R$ 120"],
  [PARTIAL, "120.00", "79.50", "R$ 40,50 em aberto"],
  [PENDING, "40.00", "0.00", "R$ 40 em aberto"],
  [PENDING, "0.00", "0.00", ""],
  [EXEMPT, "40.00", "0.00", ""],
])("%s de %s com %s pagos: %s", (paymentStatus, totalAmount, paidAmount, expected) => {
  const text = describePassengerPayment({ paymentStatus, totalAmount, paidAmount });

  // O `Intl` separa o símbolo com espaço inseparável.
  expect(text.replace(/\u00a0/g, " ")).toBe(expected);
});
