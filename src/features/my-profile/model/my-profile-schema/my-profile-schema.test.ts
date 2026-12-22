import { describe, expect, it } from "vitest";

import { MY_PROFILE_ERRORS, hasProfileChanges, myProfileSchema, toProfileFormValues } from "./my-profile-schema";

describe("myProfileSchema", () => {
  it("aceita nome válido e celular com 10, 11 dígitos ou em branco", () => {
    expect(myProfileSchema.safeParse({ name: "  Marcos Oliveira  ", phone: "(19) 99876-5432" }).success).toBe(true);
    expect(myProfileSchema.safeParse({ name: "Ana Souza", phone: "(19) 3333-4444" }).success).toBe(true);
    expect(myProfileSchema.safeParse({ name: "Ana", phone: "" }).success).toBe(true);
  });

  it("recusa nome vazio, curto demais ou acima de 150 caracteres", () => {
    const empty = myProfileSchema.safeParse({ name: "   ", phone: "" });
    expect(empty.success).toBe(false);
    expect(empty.error?.issues[0]?.message).toBe(MY_PROFILE_ERRORS.NAME_REQUIRED);

    const short = myProfileSchema.safeParse({ name: "A", phone: "" });
    expect(short.success).toBe(false);
    expect(short.error?.issues[0]?.message).toBe(MY_PROFILE_ERRORS.NAME_TOO_SHORT);

    const long = myProfileSchema.safeParse({ name: "A".repeat(151), phone: "" });
    expect(long.success).toBe(false);
    expect(long.error?.issues[0]?.message).toBe(MY_PROFILE_ERRORS.NAME_TOO_LONG);
  });

  it("recusa celular incompleto com a mensagem do desenho", () => {
    const partial = myProfileSchema.safeParse({ name: "Marcos Oliveira", phone: "(19) 9987" });

    expect(partial.success).toBe(false);
    expect(partial.error?.issues[0]?.message).toBe(MY_PROFILE_ERRORS.PHONE_INVALID);
  });
});

describe("toProfileFormValues", () => {
  it("formata o celular salvo com máscara e converte null em texto vazio", () => {
    expect(toProfileFormValues({ name: "Marcos Oliveira", phone: "19998765432" })).toEqual({
      name: "Marcos Oliveira",
      phone: "(19) 99876-5432",
    });

    expect(toProfileFormValues({ name: "Ana Souza", phone: null })).toEqual({
      name: "Ana Souza",
      phone: "",
    });
  });
});

describe("hasProfileChanges", () => {
  const saved = { name: "Marcos Oliveira", phone: "19998765432" };

  it("retorna false quando nome aparado e dígitos do celular continuam iguais", () => {
    expect(hasProfileChanges({ name: "  Marcos Oliveira ", phone: "(19) 99876-5432" }, saved)).toBe(false);
    expect(hasProfileChanges({ name: "Ana", phone: "" }, { name: "Ana", phone: null })).toBe(false);
  });

  it("retorna true quando o nome muda ou o celular muda ou é apagado", () => {
    expect(hasProfileChanges({ name: "Marcos A. Oliveira", phone: "(19) 99876-5432" }, saved)).toBe(true);
    expect(hasProfileChanges({ name: "Marcos Oliveira", phone: "(19) 99712-0045" }, saved)).toBe(true);
    expect(hasProfileChanges({ name: "Marcos Oliveira", phone: "" }, saved)).toBe(true);
  });
});
