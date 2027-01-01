import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createQueryClient, queryKeys } from "@/shared/api";

import { FRIDAY, SATURDAY } from "../../occupancy-testing";

import { BusOccupancyCard } from "./bus-occupancy-card";

const mocks = vi.hoisted(() => ({ fetchEventOccupancy: vi.fn() }));

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  fetchRead: mocks.fetchEventOccupancy,
}));

function setup() {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { ...client.getDefaultOptions().queries, retry: false } });
  function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }

  return { client, ...render(<BusOccupancyCard eventId="event-1" />, { wrapper }) };
}

describe("BusOccupancyCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.fetchEventOccupancy.mockResolvedValue({ days: [FRIDAY, SATURDAY] });
  });

  it("mostra o carregamento e depois a ocupação do evento", async () => {
    setup();

    expect(screen.getByRole("region", { name: "Ocupação dos ônibus" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(await screen.findByRole("group", { name: "Dia do evento" })).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(mocks.fetchEventOccupancy).toHaveBeenCalledWith("/api/events/event-1/occupancy");
  });

  it("contém a falha no bloco e se recupera ao tentar de novo", async () => {
    mocks.fetchEventOccupancy.mockRejectedValueOnce(new Error("Falha de rede"));
    setup();

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar a ocupação");
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(screen.getByRole("region", { name: "Ocupação dos ônibus" })).toHaveFocus();

    expect(await screen.findByRole("group", { name: "Dia do evento" })).toBeInTheDocument();
  });

  it("mantém os números na tela quando só a atualização falha", async () => {
    const { client } = setup();
    await screen.findByRole("group", { name: "Dia do evento" });
    mocks.fetchEventOccupancy.mockRejectedValue(new Error("Falha de rede"));

    await client.invalidateQueries({ queryKey: queryKeys.buses.all });

    await waitFor(() => expect(mocks.fetchEventOccupancy).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Dia do evento" })).toBeInTheDocument();
  });

  it("recomeça no dia inicial ao trocar de evento", async () => {
    const { client, rerender } = setup();
    // Já em cache, o segundo evento aparece sem passar pelo carregamento.
    client.setQueryData(queryKeys.buses.occupancy("event-2"), { days: [FRIDAY, SATURDAY] });
    fireEvent.click(await screen.findByRole("button", { name: /Sáb/ }));
    expect(screen.getByRole("button", { name: /Sáb/ })).toHaveAttribute("aria-pressed", "true");

    rerender(<BusOccupancyCard eventId="event-2" />);

    expect(screen.getByRole("button", { name: /Sex/ })).toHaveAttribute("aria-pressed", "true");
  });
});
