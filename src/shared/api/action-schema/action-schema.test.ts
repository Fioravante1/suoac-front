import { describe, expect, it } from "vitest";
import { z } from "zod";

import { actionDateTime, actionId, actionPayload } from "./action-schema";

describe("actionId", () => {
  const schema = actionId("Evento inválido.");

  it("aceita o identificador da API", () => {
    expect(schema.parse("0b6f7f7e-3c1d-4d0e-9c55-1f6a5b1c2d3e")).toBe("0b6f7f7e-3c1d-4d0e-9c55-1f6a5b1c2d3e");
  });

  it.each([undefined, null, 3, {}, "", "a b", "a/b", "a?b"])("recusa %j com a mensagem da ação", (value) => {
    expect(schema.safeParse(value).error?.issues[0].message).toBe("Evento inválido.");
  });
});

describe("actionDateTime", () => {
  it("aceita data e hora em ISO 8601", () => {
    expect(actionDateTime().safeParse("2026-10-10T12:00:00.000Z").success).toBe(true);
  });

  it.each(["", "ontem", "10/10/2026", "2026-13-45T00:00:00.000Z"])("recusa %j", (value) => {
    expect(actionDateTime().safeParse(value).success).toBe(false);
  });
});

describe("actionPayload", () => {
  const schema = actionPayload(z.object({ amount: z.number().positive() }));

  it("devolve o corpo validado, só com os campos conhecidos", () => {
    expect(schema.parse({ amount: 10, extra: true })).toEqual({ amount: 10 });
  });

  it.each([undefined, null, "texto", {}, { amount: "10" }, { amount: -1 }])(
    "recusa %j com uma mensagem só",
    (value) => {
      const issues = schema.safeParse(value).error?.issues;

      expect(issues).toHaveLength(1);
      expect(issues?.[0].message).toBe("Revise os campos destacados e tente novamente.");
    },
  );

  it("usa a mensagem que a ação escolher", () => {
    expect(actionPayload(z.string(), "Lista inválida.").safeParse(1).error?.issues[0].message).toBe("Lista inválida.");
  });
});
