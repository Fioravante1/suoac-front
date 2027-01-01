import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createQueryClient, queryKeys } from "@/shared/api";

import { useDeleteRefundMutation, useRegisterRefundMutation } from "./use-refund-mutations";

const mocks = vi.hoisted(() => ({
  registerRefundAction: vi.fn(),
  deleteRefundAction: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("../register-refund-action", () => ({ registerRefundAction: mocks.registerRefundAction }));
vi.mock("../delete-refund-action", () => ({ deleteRefundAction: mocks.deleteRefundAction }));
vi.mock("@/shared/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/auth")>()),
  redirectOnAuthError: mocks.redirect,
}));
vi.mock("@/shared/ui/toast", () => ({ useToast: () => ({ success: mocks.success, error: mocks.error }) }));

function setup<T>(useHook: () => T) {
  const client = createQueryClient();
  const invalidateQueries = vi.spyOn(client, "invalidateQueries");
  function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }

  return { ...renderHook(useHook, { wrapper }), invalidateQueries };
}

beforeEach(() => {
  vi.clearAllMocks();
});

const payload = { congregationId: "g1", amount: 10, refundedAt: "2026-10-10T12:00:00.000Z" };

describe("useRegisterRefundMutation", () => {
  function setupRegister() {
    const callbacks = { onRegistered: vi.fn(), onFailure: vi.fn() };

    return { ...setup(() => useRegisterRefundMutation("e1", callbacks)), ...callbacks };
  }

  it("avisa e atualiza as devoluções e o painel", async () => {
    mocks.registerRefundAction.mockResolvedValue({ success: true, data: { id: "r1" } });
    const { result, invalidateQueries, onRegistered } = setupRegister();

    act(() => result.current.mutate(payload));

    await waitFor(() => expect(onRegistered).toHaveBeenCalledWith(payload));
    expect(mocks.success).toHaveBeenCalledWith("Devolução registrada.");
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.refunds.all });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.all });
  });

  it("entrega a recusa com o código", async () => {
    const failure = { success: false, error: "Saldo excedido.", code: "REFUND_EXCEEDED" };
    mocks.registerRefundAction.mockResolvedValue(failure);
    const { result, invalidateQueries, onFailure } = setupRegister();

    act(() => result.current.mutate(payload));

    await waitFor(() => expect(onFailure).toHaveBeenCalledWith(failure));
    expect(invalidateQueries).not.toHaveBeenCalled();
  });

  it("sem resposta, entrega o texto do erro", async () => {
    mocks.registerRefundAction.mockRejectedValue(new Error("Failed to fetch"));
    const { result, onFailure } = setupRegister();

    act(() => result.current.mutate(payload));

    await waitFor(() => expect(onFailure).toHaveBeenCalledWith("Failed to fetch"));
  });
});

describe("useDeleteRefundMutation", () => {
  it("fecha a confirmação, avisa e atualiza o painel", async () => {
    const onDeleted = vi.fn();
    mocks.deleteRefundAction.mockResolvedValue({ success: true, data: undefined });
    const { result, invalidateQueries } = setup(() => useDeleteRefundMutation({ onDeleted }));

    act(() => result.current.mutate("r1"));

    await waitFor(() => expect(mocks.success).toHaveBeenCalledWith("Devolução estornada."));
    expect(onDeleted).toHaveBeenCalledOnce();
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.all });
  });

  it("na recusa, mostra a mensagem e mantém a confirmação aberta", async () => {
    const onDeleted = vi.fn();
    mocks.deleteRefundAction.mockResolvedValue({ success: false, error: "Sem permissão." });
    const { result } = setup(() => useDeleteRefundMutation({ onDeleted }));

    act(() => result.current.mutate("r1"));

    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith("Sem permissão."));
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it.each([
    { success: false, error: "Sessão expirada.", code: "SESSION_EXPIRED" },
    { success: false, error: "Troque a senha.", code: "PASSWORD_CHANGE_REQUIRED" },
  ])("na falha de autenticação $code, sai da tela sem avisar", async (failure) => {
    const onDeleted = vi.fn();
    mocks.deleteRefundAction.mockResolvedValue(failure);
    mocks.redirect.mockReturnValueOnce(true);
    const { result } = setup(() => useDeleteRefundMutation({ onDeleted }));

    act(() => result.current.mutate("r1"));

    await waitFor(() => expect(mocks.redirect).toHaveBeenCalledWith(failure));
    expect(onDeleted).not.toHaveBeenCalled();
    expect(mocks.error).not.toHaveBeenCalled();
  });
});
