import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MoveSeatResult } from "@/features/move-passenger-seat";

import type { SeatSwap } from "../boarding-state";

import { useSeatSwapFlow } from "./use-seat-swap-flow";

const mocks = vi.hoisted(() => ({ mutate: vi.fn(), success: vi.fn(), error: vi.fn(), redirect: vi.fn() }));

vi.mock("@/features/move-passenger-seat", () => ({
  SEAT_TAKEN_CODE: "SEAT_TAKEN",
  useMovePassengerSeatMutation: () => ({ mutate: mocks.mutate, isPending: false }),
}));
vi.mock("@/shared/auth", () => ({ redirectOnAuthError: mocks.redirect }));
vi.mock("@/shared/ui/toast", () => ({ useToast: () => ({ success: mocks.success, error: mocks.error }) }));

const target = { busId: "b2", busNumber: 2, seatNumber: 7 };
const swap = {
  passenger: { eventPassengerId: "ep1", name: "João" },
  origin: { busId: "b1", busNumber: 1, seatNumber: 3 },
  target,
  lostSeat: null,
} as SeatSwap;

function confirmWith(answer: MoveSeatResult) {
  const callbacks = { onMoved: vi.fn(), onSeatTaken: vi.fn() };
  mocks.mutate.mockImplementation((_input, options) => options.onSuccess(answer));
  const { result } = renderHook(() => useSeatSwapFlow({ swap, eventDayId: "d1", ...callbacks }));

  act(() => result.current.confirm());

  return callbacks;
}

describe("useSeatSwapFlow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.redirect.mockReturnValue(false);
  });

  it("volta para a escolha quando outra pessoa ocupou a poltrona", () => {
    const { onSeatTaken } = confirmWith({ success: false, error: "Ocupada.", code: "SEAT_TAKEN" });

    expect(onSeatTaken).toHaveBeenCalledWith(target);
    expect(mocks.error).not.toHaveBeenCalled();
  });

  it("mostra as outras recusas", () => {
    confirmWith({ success: false, error: "Evento encerrado." });

    expect(mocks.error).toHaveBeenCalledWith("Evento encerrado.");
  });

  it.each([
    { success: false as const, error: "Sessão expirada.", code: "SESSION_EXPIRED" },
    { success: false as const, error: "Troque a senha.", code: "PASSWORD_CHANGE_REQUIRED" },
  ])("na falha de autenticação $code, sai da tela sem avisar", (failure) => {
    mocks.redirect.mockReturnValue(true);

    const { onMoved, onSeatTaken } = confirmWith(failure);

    expect(mocks.redirect).toHaveBeenCalledWith(failure);
    expect(mocks.error).not.toHaveBeenCalled();
    expect(onMoved).not.toHaveBeenCalled();
    expect(onSeatTaken).not.toHaveBeenCalled();
  });
});
