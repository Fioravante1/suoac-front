import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ signOutAction: vi.fn(), hardNavigate: vi.fn(), announceAccount: vi.fn() }));

vi.mock("../api/sign-out-action", () => ({ signOutAction: mocks.signOutAction }));
vi.mock("@/shared/lib/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/lib/navigation")>()),
  hardNavigate: mocks.hardNavigate,
}));

vi.mock("@/shared/auth", () => ({ announceAccount: mocks.announceAccount }));

import { signOut } from "./sign-out";

describe("signOut", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("abre a tela de entrada com recarga quando a sessão é encerrada", async () => {
    mocks.signOutAction.mockRejectedValue(
      Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;push;/login;307;" }),
    );

    void signOut();

    await vi.waitFor(() => expect(mocks.hardNavigate).toHaveBeenCalledExactlyOnceWith("/login"));
    expect(mocks.announceAccount).toHaveBeenCalledExactlyOnceWith(null);
  });

  it("continua pendente até o próximo documento abrir, para o aviso de saída não sumir antes", async () => {
    mocks.signOutAction.mockResolvedValue(undefined);
    const onSettled = vi.fn();

    void signOut().finally(onSettled);

    await vi.waitFor(() => expect(mocks.hardNavigate).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(onSettled).not.toHaveBeenCalled();
  });

  it("repassa a falha e não navega quando a saída não chega ao servidor", async () => {
    const failure = new TypeError("Failed to fetch");
    mocks.signOutAction.mockRejectedValue(failure);

    await expect(signOut()).rejects.toBe(failure);
    expect(mocks.hardNavigate).not.toHaveBeenCalled();
    expect(mocks.announceAccount).not.toHaveBeenCalled();
  });
});
