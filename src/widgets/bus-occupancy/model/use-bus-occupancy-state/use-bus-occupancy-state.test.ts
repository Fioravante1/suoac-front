import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BUS_FILTERS, OCCUPANCY_DAY_STATUSES } from "@/entities/bus";

import { FRIDAY, SATURDAY, buildBus, buildDay } from "../../occupancy-testing";

import { useBusOccupancyState } from "./use-bus-occupancy-state";

const DAYS = [FRIDAY, SATURDAY];

function numbers(buses: { number: number }[]) {
  return buses.map(({ number }) => number);
}

describe("useBusOccupancyState", () => {
  it("começa no primeiro dia ativo, sem filtro e nos quatro primeiros ônibus", () => {
    const cancelled = buildDay({ id: "cancelled", status: OCCUPANCY_DAY_STATUSES.CANCELLED });
    const { result } = renderHook(() => useBusOccupancyState([cancelled, ...DAYS]));

    expect(result.current.selectedDay?.id).toBe("friday");
    expect(result.current.filter).toBe(BUS_FILTERS.ALL);
    expect(numbers(result.current.pageBuses)).toEqual([1, 2, 3, 4]);
    expect(result.current.totalPages).toBe(2);
  });

  it("volta à primeira página ao trocar o filtro", () => {
    const { result } = renderHook(() => useBusOccupancyState(DAYS));

    act(() => result.current.setPage(2));
    expect(numbers(result.current.pageBuses)).toEqual([5, 6]);

    act(() => result.current.selectFilter(BUS_FILTERS.FULL));
    expect(result.current.page).toBe(1);
    expect(numbers(result.current.filteredBuses)).toEqual([1, 2, 3, 4]);
  });

  it("diz se a navegação voltou, e recomeça para a frente ao trocar o filtro ou o dia", () => {
    const { result } = renderHook(() => useBusOccupancyState(DAYS));
    expect(result.current.isGoingBack).toBe(false);

    act(() => result.current.setPage(2));
    expect(result.current.isGoingBack).toBe(false);
    act(() => result.current.setPage(1));
    expect(result.current.isGoingBack).toBe(true);

    act(() => result.current.selectFilter(BUS_FILTERS.FULL));
    expect(result.current.isGoingBack).toBe(false);
  });

  it("volta à primeira página e ao filtro Todos ao trocar o dia", () => {
    const { result } = renderHook(() => useBusOccupancyState(DAYS));

    act(() => result.current.setPage(2));
    act(() => result.current.selectDay("saturday"));
    act(() => result.current.selectDay("friday"));
    expect(result.current.page).toBe(1);

    act(() => result.current.selectFilter(BUS_FILTERS.AVAILABLE));
    act(() => result.current.selectDay("saturday"));
    expect(result.current.filter).toBe(BUS_FILTERS.ALL);
  });

  it("recua para a última página quando uma atualização encolhe a lista", () => {
    const { result, rerender } = renderHook(({ days }) => useBusOccupancyState(days), {
      initialProps: { days: DAYS },
    });

    act(() => result.current.setPage(2));
    rerender({ days: [buildDay({ buses: [buildBus(1, 10)] }), SATURDAY] });

    expect(result.current.page).toBe(1);
    expect(numbers(result.current.pageBuses)).toEqual([1]);
  });

  it("volta ao dia inicial quando o dia aberto deixa de existir", () => {
    const { result, rerender } = renderHook(({ days }) => useBusOccupancyState(days), {
      initialProps: { days: DAYS },
    });

    act(() => result.current.selectDay("saturday"));
    rerender({ days: [FRIDAY] });

    expect(result.current.selectedDay?.id).toBe("friday");
  });

  it("não tem dia selecionado num evento sem dias", () => {
    const { result } = renderHook(() => useBusOccupancyState([]));

    expect(result.current.selectedDay).toBeUndefined();
    expect(result.current.totalPages).toBe(1);
  });
});
