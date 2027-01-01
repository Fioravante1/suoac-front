import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createQueryClient, queryKeys } from "@/shared/api";

import { useDeletePaymentMutation, useRegisterPaymentMutation } from "./use-payment-mutations";

const mocks = vi.hoisted(() => ({
  registerPaymentAction: vi.fn(),
  deletePaymentAction: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("./register-payment-action", () => ({ registerPaymentAction: mocks.registerPaymentAction }));
vi.mock("./delete-payment-action", () => ({ deletePaymentAction: mocks.deletePaymentAction }));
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

const target = { eventId: "e1", eventPassengerId: "ep1" };
const payload = { amount: 10, paidAt: "2026-05-01T00:00:00.000Z" };

describe("useRegisterPaymentMutation", () => {
  it("avisa e atualiza pagamentos, painel e ônibus", async () => {
    mocks.registerPaymentAction.mockResolvedValue({ success: true, data: { id: "p1" } });
    const { result, invalidateQueries } = setup(() => useRegisterPaymentMutation(target));

    await act(() => result.current.mutateAsync(payload));

    expect(mocks.registerPaymentAction).toHaveBeenCalledWith("ep1", payload);
    expect(mocks.success).toHaveBeenCalledWith("Pagamento registrado.");
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.payments.list("ep1") });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.all });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.buses.all });
  });

  it("devolve a recusa a quem chamou, sem aviso nem atualização", async () => {
    const failure = { success: false, error: "Valor excede o saldo." };
    mocks.registerPaymentAction.mockResolvedValue(failure);
    const { result, invalidateQueries } = setup(() => useRegisterPaymentMutation(target));

    await act(async () => expect(await result.current.mutateAsync(payload)).toEqual(failure));

    expect(mocks.success).not.toHaveBeenCalled();
    expect(mocks.error).not.toHaveBeenCalled();
    expect(invalidateQueries).not.toHaveBeenCalled();
  });
});

describe("useDeletePaymentMutation", () => {
  it("fecha a confirmação, avisa e atualiza o painel", async () => {
    const onFinished = vi.fn();
    mocks.deletePaymentAction.mockResolvedValue({ success: true, data: undefined });
    const { result, invalidateQueries } = setup(() => useDeletePaymentMutation({ ...target, onFinished }));

    act(() => result.current.mutate("p1"));

    await waitFor(() => expect(mocks.success).toHaveBeenCalledWith("Pagamento removido."));
    expect(onFinished).toHaveBeenCalledOnce();
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.all });
  });

  it("na recusa, fecha a confirmação e oferece tentar de novo", async () => {
    const onFinished = vi.fn();
    mocks.deletePaymentAction.mockResolvedValue({ success: false, error: "Prazo encerrado." });
    const { result, invalidateQueries } = setup(() => useDeletePaymentMutation({ ...target, onFinished }));

    act(() => result.current.mutate("p1"));

    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith("Prazo encerrado.", expect.anything()));
    expect(onFinished).toHaveBeenCalledOnce();
    expect(invalidateQueries).not.toHaveBeenCalled();

    const { action } = mocks.error.mock.calls[0][1];
    expect(action.label).toBe("Tentar novamente");
    act(() => action.onClick());

    await waitFor(() => expect(mocks.deletePaymentAction).toHaveBeenCalledTimes(2));
    expect(mocks.deletePaymentAction).toHaveBeenLastCalledWith("p1");
  });

  it.each([
    { success: false, error: "Sessão expirada.", code: "SESSION_EXPIRED" },
    { success: false, error: "Troque a senha.", code: "PASSWORD_CHANGE_REQUIRED" },
  ])("na falha de autenticação $code, sai da tela sem avisar", async (failure) => {
    const onFinished = vi.fn();
    mocks.deletePaymentAction.mockResolvedValue(failure);
    mocks.redirect.mockReturnValueOnce(true);
    const { result } = setup(() => useDeletePaymentMutation({ ...target, onFinished }));

    act(() => result.current.mutate("p1"));

    await waitFor(() => expect(mocks.redirect).toHaveBeenCalledWith(failure));
    expect(onFinished).not.toHaveBeenCalled();
    expect(mocks.error).not.toHaveBeenCalled();
  });
});
