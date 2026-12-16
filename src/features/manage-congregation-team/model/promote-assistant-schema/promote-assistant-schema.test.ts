import { describe, expect, it } from "vitest";

import { promoteAssistantSchema, toPromoteAssistantPayload } from "./promote-assistant-schema";

describe("promoteAssistantSchema", () => {
  it("aceita dados válidos com e sem telefone", () => {
    expect(
      promoteAssistantSchema.safeParse({
        name: "Paulo Lima",
        email: "paulo@email.com",
        phone: "(19) 99812-3344",
      }).success,
    ).toBe(true);

    expect(
      promoteAssistantSchema.safeParse({
        name: "Paulo Lima",
        email: "paulo@email.com",
        phone: "",
      }).success,
    ).toBe(true);
  });

  it("recusa telefone incompleto e e-mail inválido", () => {
    expect(
      promoteAssistantSchema.safeParse({
        name: "Paulo Lima",
        email: "invalido",
        phone: "(19) 9981",
      }).success,
    ).toBe(false);
  });

  it("normaliza payload com e-mail minúsculo e apenas dígitos no telefone", () => {
    expect(
      toPromoteAssistantPayload({
        name: "  Paulo Lima ",
        email: " PAULO@EMAIL.COM ",
        phone: "(19) 99812-3344",
      }),
    ).toEqual({
      name: "Paulo Lima",
      email: "paulo@email.com",
      phone: "19998123344",
    });
  });
});
