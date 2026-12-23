import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OCCUPANCY_DAY_STATUSES, type EventOccupancy } from "@/entities/bus";
import { createQueryClient } from "@/shared/api";

const mocks = vi.hoisted(() => ({ fetchOccupancy: vi.fn(), addBusesAction: vi.fn() }));

vi.mock("@/entities/bus", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/bus")>()),
  eventOccupancyOptions: (eventId: string) => ({
    queryKey: ["suoac", "buses", "occupancy", eventId],
    queryFn: mocks.fetchOccupancy,
    // Sem espera entre as tentativas: o teste não depende do relógio.
    retryDelay: 0,
  }),
}));
vi.mock("../../api/add-buses-action", () => ({ addBusesAction: mocks.addBusesAction }));
vi.mock("@/shared/auth", () => ({ useAuthPermissions: () => ({ isCircuitUser: true }) }));
vi.mock("@/shared/ui/toast", () => ({ useToast: () => ({ success: vi.fn() }) }));

import { ADD_BUSES_ERRORS } from "../../model";

import { AddBusesModal } from "./add-buses-modal";

function buildOccupancy(busCount: number): EventOccupancy {
  return {
    days: [
      {
        id: "fri",
        date: "2026-10-23T00:00:00.000Z",
        status: OCCUPANCY_DAY_STATUSES.ACTIVE,
        departureTime: "06:30",
        returnTime: "18:30",
        passengers: 0,
        capacity: busCount * 46,
        occupied: 0,
        free: busCount * 46,
        withoutSeat: 0,
        buses: Array.from({ length: busCount }, (_, index) => ({
          id: `bus-${index + 1}`,
          number: index + 1,
          label: null,
          capacity: 46,
          occupiedSeats: [],
        })),
      },
    ],
  };
}

/** Consulta e mutação de verdade: o que se testa é a ordem entre a falha, a recarga e o botão. */
describe("envio sem confirmação da API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
    mocks.fetchOccupancy.mockResolvedValueOnce(buildOccupancy(0));
    mocks.addBusesAction.mockResolvedValue({ success: false, error: ADD_BUSES_ERRORS.UNCONFIRMED });
  });

  async function submitOnce() {
    render(
      <QueryClientProvider client={createQueryClient()}>
        <AddBusesModal eventId="event-1" open onClose={vi.fn()} />
      </QueryClientProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Adicionar 1 ônibus" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(ADD_BUSES_ERRORS.UNCONFIRMED);
  }

  it("só libera um novo envio depois de mostrar os ônibus que já entraram", async () => {
    let resolve: (value: EventOccupancy) => void = () => {};
    mocks.fetchOccupancy.mockReturnValueOnce(new Promise((done) => (resolve = done)));
    await submitOnce();

    expect(await screen.findByRole("button", { name: "Atualizando…" })).toBeDisabled();
    resolve(buildOccupancy(1));

    await waitFor(() => expect(screen.getByRole("button", { name: "Adicionar 1 ônibus" })).toBeEnabled());
    expect(screen.getByRole("listitem")).toHaveTextContent(/1.*2 ônibus/);
    expect(mocks.addBusesAction).toHaveBeenCalledTimes(1);
  });

  it("mantém o envio bloqueado se a recarga falhar, até uma nova tentativa dar certo", async () => {
    mocks.fetchOccupancy.mockRejectedValueOnce(new Error("503")).mockRejectedValueOnce(new Error("503"));
    await submitOnce();
    const retry = await screen.findByRole("button", { name: "Tentar novamente" });

    expect(screen.getByRole("button", { name: "Adicionar 1 ônibus" })).toBeDisabled();
    // Uma vez pelo erro e outra pelo aviso que cresceu com o "Tentar novamente".
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(2);

    mocks.fetchOccupancy.mockResolvedValueOnce(buildOccupancy(1));
    fireEvent.click(retry);

    await waitFor(() => expect(screen.getByRole("button", { name: "Adicionar 1 ônibus" })).toBeEnabled());
    expect(screen.getByRole("listitem")).toHaveTextContent(/1.*2 ônibus/);
  });
});
