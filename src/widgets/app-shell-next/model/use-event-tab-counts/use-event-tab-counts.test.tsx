import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createQueryClient } from "@/shared/api";

import { useEventTabCounts } from "./use-event-tab-counts";

const mocks = vi.hoisted(() => ({
  isPanelDesktop: true,
  isCircuitUser: true,
  fetchEventPassengers: vi.fn(),
  fetchCongregations: vi.fn(),
  fetchEventOccupancy: vi.fn(),
}));

vi.mock("@/entities/event-passenger/api/event-passenger.queries", () => ({
  fetchEventPassengers: mocks.fetchEventPassengers,
  fetchEventPassenger: vi.fn(),
  fetchEventPassengersFinancial: vi.fn(),
}));
vi.mock("@/entities/congregation/api/congregation.queries", () => ({
  fetchCongregations: mocks.fetchCongregations,
  fetchCongregation: vi.fn(),
}));

vi.mock("@/shared/auth", () => ({ useAuthPermissions: () => ({ isCircuitUser: mocks.isCircuitUser }) }));

vi.mock("@/entities/bus/api/bus-occupancy/bus-occupancy-query", () => ({
  fetchEventOccupancy: mocks.fetchEventOccupancy,
}));

vi.mock("@/shared/lib", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/lib")>()),
  useIsPanelDesktop: () => mocks.isPanelDesktop,
}));

function page(total: number) {
  return { data: [], meta: { total, page: 1, limit: 10, totalPages: Math.ceil(total / 10) } };
}

/** Ocupação de um dia ativo com essa quantidade de ônibus. */
function occupancy(busCount: number) {
  return { days: [{ id: "day-1", status: "ACTIVE", buses: Array.from({ length: busCount }, () => ({})) }] };
}

// O cliente do app, que lança no error boundary toda falha que não é de sessão. Sem a nova
// tentativa, para a falha chegar logo ao estado de erro.

function createClient() {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { ...client.getDefaultOptions().queries, retry: false } });

  return client;
}

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={createClient()}>{children}</QueryClientProvider>;
}

describe("useEventTabCounts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isCircuitUser = true;
    mocks.isPanelDesktop = true;
    mocks.fetchEventOccupancy.mockResolvedValue(occupancy(19));
  });

  it("conta os inscritos, os ônibus do evento e as congregações do circuito", async () => {
    mocks.fetchEventPassengers.mockResolvedValue(page(912));
    mocks.fetchCongregations.mockResolvedValue(page(20));

    const { result } = renderHook(() => useEventTabCounts("event-1", "circuit-1"), { wrapper });

    await waitFor(() => expect(result.current).toEqual({ passengers: 912, buses: 19, congregations: 20 }));
    expect(mocks.fetchEventOccupancy).toHaveBeenCalledWith("event-1");
    expect(mocks.fetchEventPassengers).toHaveBeenCalledWith("event-1", 1);
    expect(mocks.fetchCongregations).toHaveBeenCalledWith("circuit-1", 1);
  });

  it("deixa o contador de fora enquanto carrega", () => {
    mocks.fetchEventPassengers.mockReturnValue(new Promise(() => {}));
    mocks.fetchCongregations.mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(() => useEventTabCounts("event-1", "circuit-1"), { wrapper });

    expect(result.current.passengers).toBeUndefined();
    expect(result.current.congregations).toBeUndefined();
  });

  it("deixa de fora só o contador cuja lista falhou, sem derrubar a tela", async () => {
    mocks.fetchEventPassengers.mockRejectedValue(new Error("falhou"));
    mocks.fetchCongregations.mockResolvedValue(page(20));

    const { result } = renderHook(() => useEventTabCounts("event-1", "circuit-1"), { wrapper });

    await waitFor(() => expect(result.current.congregations).toBe(20));
    // Com a falha já no estado de erro, o hook segue de pé e só o contador some.
    await waitFor(() => expect(mocks.fetchEventPassengers).toHaveBeenCalledTimes(1));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(result.current.passengers).toBeUndefined();
  });

  it("não busca nada sem evento nem circuito", () => {
    renderHook(() => useEventTabCounts("", ""), { wrapper });

    expect(mocks.fetchEventPassengers).not.toHaveBeenCalled();
    expect(mocks.fetchCongregations).not.toHaveBeenCalled();
    expect(mocks.fetchEventOccupancy).not.toHaveBeenCalled();
  });

  it("deixa a aba Ônibus sem contador enquanto o evento não tem ônibus", async () => {
    mocks.fetchEventPassengers.mockResolvedValue(page(1));
    mocks.fetchCongregations.mockResolvedValue(page(1));
    mocks.fetchEventOccupancy.mockResolvedValue(occupancy(0));

    const { result } = renderHook(() => useEventTabCounts("event-1", "circuit-1"), { wrapper });

    await waitFor(() => expect(result.current.passengers).toBe(1));
    expect(result.current.buses).toBeUndefined();
  });

  it("tira só o contador de ônibus quando a ocupação falha", async () => {
    mocks.fetchEventPassengers.mockResolvedValue(page(5));
    mocks.fetchCongregations.mockResolvedValue(page(1));
    mocks.fetchEventOccupancy.mockRejectedValue(new Error("falhou"));

    const { result } = renderHook(() => useEventTabCounts("event-1", "circuit-1"), { wrapper });

    await waitFor(() => expect(result.current.passengers).toBe(5));
    expect(result.current.buses).toBeUndefined();
  });

  it("não busca ônibus nem congregações do circuito para papel de congregação", async () => {
    mocks.isCircuitUser = false;
    mocks.fetchEventPassengers.mockResolvedValue(page(5));
    const { result } = renderHook(() => useEventTabCounts("e1", "c1"), { wrapper });
    await waitFor(() => expect(result.current.passengers).toBe(5));
    expect(mocks.fetchCongregations).not.toHaveBeenCalled();
    expect(mocks.fetchEventOccupancy).not.toHaveBeenCalled();
  });

  it("não busca os inscritos com a congregação fora do evento", () => {
    mocks.isCircuitUser = false;
    const { result } = renderHook(() => useEventTabCounts("e1", "c1", { isParticipating: false }), { wrapper });

    expect(mocks.fetchEventPassengers).not.toHaveBeenCalled();
    expect(result.current.passengers).toBeUndefined();
  });

  it("não dispara contadores desktop no celular ou tablet e busca ao entrar no desktop", async () => {
    mocks.isPanelDesktop = false;
    mocks.fetchEventPassengers.mockResolvedValue(page(912));
    mocks.fetchCongregations.mockResolvedValue(page(20));

    const { result, rerender } = renderHook(() => useEventTabCounts("e1", "c1"), { wrapper });

    expect(mocks.fetchEventPassengers).not.toHaveBeenCalled();
    expect(mocks.fetchCongregations).not.toHaveBeenCalled();
    expect(mocks.fetchEventOccupancy).not.toHaveBeenCalled();
    expect(result.current).toEqual({ passengers: undefined, congregations: undefined });

    mocks.isPanelDesktop = true;
    rerender();

    await waitFor(() => expect(result.current.passengers).toBe(912));
    expect(mocks.fetchCongregations).toHaveBeenCalledWith("c1", 1);
  });
});
