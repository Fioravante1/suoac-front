import { describe, expect, it } from "vitest";

import { getTodayDateString } from "@/shared/lib";

import { createRegisterRefundSchema, toCreateRefundPayload } from "./register-refund-schema";

describe("createRegisterRefundSchema", () => {
  it("aceita valor válido até o limite pendente", () => {
    const schema = createRegisterRefundSchema(100);
    const parsed = schema.safeParse({
      amount: 100,
      refundedAt: getTodayDateString(),
      observations: "Pix",
    });

    expect(parsed.success).toBe(true);
  });

  it("recusa valor acima do saldo pendente", () => {
    const schema = createRegisterRefundSchema(100);
    const parsed = schema.safeParse({
      amount: 100.01,
      refundedAt: getTodayDateString(),
    });

    expect(parsed.success).toBe(false);
  });

  it("recusa data futura", () => {
    const schema = createRegisterRefundSchema(100);
    const parsed = schema.safeParse({
      amount: 50,
      refundedAt: "2099-01-01",
    });

    expect(parsed.success).toBe(false);
  });

  it("gera ISO com meio-dia UTC para datas passadas e omite observações em branco", () => {
    const payload = toCreateRefundPayload("g1", {
      amount: 40,
      refundedAt: "2026-10-10",
      observations: "   ",
    });

    expect(payload).toEqual({
      congregationId: "g1",
      amount: 40,
      refundedAt: "2026-10-10T12:00:00.000Z",
    });
  });
});
