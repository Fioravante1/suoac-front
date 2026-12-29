import { describe, expect, it } from "vitest";

import { PAYMENT_STATUS_LABELS } from "@/entities/event-passenger";

import { PAYMENT_LEGEND, isPaymentOpen } from "./payment-tone";

describe("status do pagamento no embarque", () => {
  it("a legenda explica todos os status", () => {
    expect([...PAYMENT_LEGEND].sort()).toEqual(Object.keys(PAYMENT_STATUS_LABELS).sort());
  });

  it("só o pendente e o parcial devem", () => {
    expect(PAYMENT_LEGEND.filter(isPaymentOpen)).toEqual(["PARTIAL", "PENDING"]);
  });
});
