import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createQueryClient, queryKeys } from "@/shared/api";

import { useDeleteCongregationMutation } from "./use-congregation-mutations";

const mocks = vi.hoisted(() => ({
  deleteCongregationAction: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("./delete-congregation-action", () => ({ deleteCongregationAction: mocks.deleteCongregationAction }));
vi.mock("./create-congregation-action", () => ({ createCongregationAction: vi.fn() }));
vi.mock("./update-congregation-action", () => ({ updateCongregationAction: vi.fn() }));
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

describe("useDeleteCongregationMutation", () => {
  it("avisa, fecha e atualiza o que mudou", async () => {
    const onFinished = vi.fn();
    mocks.deleteCongregationAction.mockResolvedValue({ success: true, data: undefined });
    const { result, invalidateQueries } = setup(() => useDeleteCongregationMutation({ onFinished }));

    act(() => result.current.mutate("g1"));

    await waitFor(() => expect(mocks.success).toHaveBeenCalledWith("Congregação excluída."));
    expect(mocks.deleteCongregationAction).toHaveBeenCalledWith("g1");
    expect(onFinished).toHaveBeenCalledOnce();
    expect(invalidateQueries.mock.calls).toEqual([
      [{ queryKey: queryKeys.congregations.all }],
      [{ queryKey: queryKeys.dashboard.all }],
    ]);
  });

  it("na recusa, fecha a confirmação e oferece tentar de novo", async () => {
    const onFinished = vi.fn();
    mocks.deleteCongregationAction.mockResolvedValue({ success: false, error: "Recusado." });
    const { result, invalidateQueries } = setup(() => useDeleteCongregationMutation({ onFinished }));

    await act(() => result.current.mutateAsync("g1"));

    expect(invalidateQueries).not.toHaveBeenCalled();
    expect(mocks.success).not.toHaveBeenCalled();
    expect(onFinished).toHaveBeenCalledOnce();
    expect(mocks.error).toHaveBeenCalledWith("Recusado.", {
      action: { label: "Tentar novamente", onClick: expect.any(Function) },
    });
  });

  it.each([
    { success: false, error: "Sessão expirada.", code: "SESSION_EXPIRED" },
    { success: false, error: "Troque a senha.", code: "PASSWORD_CHANGE_REQUIRED" },
  ])("na falha de autenticação $code, sai da tela sem avisar", async (failure) => {
    const onFinished = vi.fn();
    mocks.deleteCongregationAction.mockResolvedValue(failure);
    mocks.redirect.mockReturnValueOnce(true);
    const { result } = setup(() => useDeleteCongregationMutation({ onFinished }));

    act(() => result.current.mutate("g1"));

    await waitFor(() => expect(mocks.redirect).toHaveBeenCalledWith(failure));
    expect(onFinished).not.toHaveBeenCalled();
    expect(mocks.error).not.toHaveBeenCalled();
  });
});
