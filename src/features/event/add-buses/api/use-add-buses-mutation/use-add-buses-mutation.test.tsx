import type { ReactNode } from "react";
import { onlineManager, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createQueryClient, queryKeys } from "@/shared/api";

const mocks = vi.hoisted(() => ({ addBusesAction: vi.fn(), toastSuccess: vi.fn() }));

vi.mock("../add-buses-action", () => ({ addBusesAction: mocks.addBusesAction }));
vi.mock("@/shared/ui/toast", () => ({ useToast: () => ({ success: mocks.toastSuccess }) }));

import { ADD_BUSES_ERRORS } from "../../model";

import { useAddBusesMutation } from "./use-add-buses-mutation";

const payload = { eventDayIds: ["day-1"], quantity: 1 };

function renderMutation() {
  const queryClient = createQueryClient();
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");

  function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }

  return { ...renderHook(() => useAddBusesMutation("event-1"), { wrapper }), invalidateQueries };
}

describe("useAddBusesMutation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    onlineManager.setOnline(true);
  });

  it.each([
    [1, "1 ônibus adicionado."],
    [4, "4 ônibus adicionados."],
  ])("com %i criado(s), confirma e recarrega ocupação, inscritos e painel", async (count, message) => {
    mocks.addBusesAction.mockResolvedValue({ success: true, data: count });
    const { result, invalidateQueries } = renderMutation();

    await act(() => result.current.mutateAsync(payload));

    expect(mocks.addBusesAction).toHaveBeenCalledWith("event-1", payload);
    expect(mocks.toastSuccess).toHaveBeenCalledWith(message);
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.buses.all });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.eventPassengers.all });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.all });
  });

  it("sem resposta da action, devolve a falha e recarrega: os ônibus podem ter entrado", async () => {
    mocks.addBusesAction.mockRejectedValue(new Error("Failed to fetch"));
    const { result, invalidateQueries } = renderMutation();

    const response = await act(() => result.current.mutateAsync(payload));

    expect(response).toEqual({ success: false, error: ADD_BUSES_ERRORS.UNCONFIRMED });
    expect(mocks.toastSuccess).not.toHaveBeenCalled();
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.buses.all });
  });

  it("sem rede, falha na hora em vez de guardar o envio para depois", async () => {
    onlineManager.setOnline(false);
    mocks.addBusesAction.mockRejectedValue(new Error("Failed to fetch"));
    const { result } = renderMutation();

    const response = await act(() => result.current.mutateAsync(payload));

    expect(response).toEqual({ success: false, error: ADD_BUSES_ERRORS.UNCONFIRMED });
  });
});
