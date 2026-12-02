import { describe, expect, it } from "vitest";

import { voluntaryChangePasswordSchema } from "./voluntary-change-password-schema";

const valid = {
  currentPassword: "80275@Suoac",
  newPassword: "NovaSenha@Forte123",
  confirmPassword: "NovaSenha@Forte123",
  revokeOtherSessions: true,
};

describe("voluntaryChangePasswordSchema", () => {
  it("aceita a troca completa, com ou sem encerrar os outros dispositivos", () => {
    expect(voluntaryChangePasswordSchema.safeParse(valid).success).toBe(true);
    expect(voluntaryChangePasswordSchema.safeParse({ ...valid, revokeOtherSessions: false }).success).toBe(true);
  });

  it("exige a escolha sobre os outros dispositivos", () => {
    expect(voluntaryChangePasswordSchema.safeParse({ ...valid, revokeOtherSessions: undefined }).success).toBe(false);
  });

  it("mantém as regras da senha do primeiro acesso", () => {
    expect(
      voluntaryChangePasswordSchema.safeParse({
        ...valid,
        newPassword: "senhalongaaaa",
        confirmPassword: "senhalongaaaa",
      }).success,
    ).toBe(false);
    expect(voluntaryChangePasswordSchema.safeParse({ ...valid, confirmPassword: "Outra@Senha123" }).success).toBe(
      false,
    );
    expect(
      voluntaryChangePasswordSchema.safeParse({
        ...valid,
        newPassword: valid.currentPassword,
        confirmPassword: valid.currentPassword,
      }).success,
    ).toBe(false);
  });
});
