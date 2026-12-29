import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createQueryClient, queryKeys } from "@/shared/api";

const mocks = vi.hoisted(() => ({ movePassengerSeatAction: vi.fn() }));

vi.mock("./move-passenger-seat-action", () => ({ movePassengerSeatAction: mocks.movePassengerSeatAction }));

import { useMovePassengerSeatMutation } from "./use-move-passenger-seat-mutation";

const input = { eventPassengerId: "ep-1", eventDayId: "day-1", busId: "bus-7", seatNumber: 19 };

function renderMutation() {
  const queryClient = createQueryClient();
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");

  function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }

  const { result } = renderHook(() => useMovePassengerSeatMutation(), { wrapper });

  return { result, invalidateQueries };
}

describe("useMovePassengerSeatMutation", () => {
  beforeEach(() => vi.clearAllMocks());

  it("recarrega plantas, inscrições e painel depois da troca", async () => {
    mocks.movePassengerSeatAction.mockResolvedValue({ success: true, data: {} });
    const { result, invalidateQueries } = renderMutation();

    await act(() => result.current.mutateAsync(input));

    expect(mocks.movePassengerSeatAction).toHaveBeenCalledWith(input);
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.buses.all });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.eventPassengers.all });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.all });
  });

  it("na recusa recarrega só as plantas, que ficaram velhas", async () => {
    mocks.movePassengerSeatAction.mockResolvedValue({ success: false, error: "Ocupada", code: "SEAT_TAKEN" });
    const { result, invalidateQueries } = renderMutation();

    await act(() => result.current.mutateAsync(input));

    expect(invalidateQueries).toHaveBeenCalledTimes(1);
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.buses.all });
  });
});
