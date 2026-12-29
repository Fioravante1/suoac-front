import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LUCIA } from "../../boarding-testing";

import { BOARDING_TABS, useBoardingState } from "./use-boarding-state";

const origin = { busId: "bus-3", busNumber: 3, seatNumber: 14 };
const target = { busId: "bus-3", busNumber: 3, seatNumber: 19 };

function renderState() {
  return renderHook(() => useBoardingState("bus-3")).result;
}

function renderSwap() {
  const result = renderState();
  act(() => result.current.togglePassenger(LUCIA.eventPassengerId));
  act(() => result.current.startSwap({ passenger: LUCIA, origin, busId: "bus-3" }));

  return result;
}

describe("useBoardingState", () => {
  it("escolher de novo desmarca, e abrir outro ônibus limpa a escolha", () => {
    const result = renderState();

    act(() => result.current.togglePassenger("ep-1"));
    expect(result.current.selectedId).toBe("ep-1");
    act(() => result.current.togglePassenger("ep-1"));
    expect(result.current.selectedId).toBeNull();
    act(() => result.current.togglePassenger("ep-1"));
    act(() => result.current.openBus("bus-7"));
    expect(result.current).toMatchObject({ busId: "bus-7", selectedId: null });
  });

  it("a troca abre na planta, e desistir volta ao ônibus e à ficha de origem", () => {
    const result = renderSwap();
    expect(result.current.tab).toBe(BOARDING_TABS.PLAN);

    act(() => result.current.browseSwapBus("bus-7"));
    act(() => result.current.cancelSwap());
    expect(result.current).toMatchObject({ busId: "bus-3", swap: null, selectedId: LUCIA.eventPassengerId });
  });

  it("mudar de ônibus desfaz a poltrona escolhida; ficar no mesmo, não", () => {
    const result = renderSwap();
    act(() => result.current.chooseTarget(target));

    act(() => result.current.browseSwapBus("bus-3"));
    expect(result.current.swap?.target).toEqual(target);
    act(() => result.current.browseSwapBus("bus-7"));
    expect(result.current.swap?.target).toBeNull();
  });

  it("a poltrona perdida volta para a escolha e some na próxima", () => {
    const result = renderSwap();
    act(() => result.current.chooseTarget(target));

    act(() => result.current.loseTarget(target));
    expect(result.current.swap).toMatchObject({ target: null, lostSeat: target });
    act(() => result.current.chooseTarget({ ...target, seatNumber: 22 }));
    expect(result.current.swap?.lostSeat).toBeNull();
  });

  it("a troca feita segue a pessoa até o ônibus novo", () => {
    const result = renderSwap();

    act(() => result.current.finishSwap("bus-7"));
    expect(result.current).toMatchObject({ busId: "bus-7", swap: null, selectedId: LUCIA.eventPassengerId });
  });
});
