import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { queryKeys } from "@/shared/api";

import { EVENT, FULL_SATURDAY, buildCongregations, renderWithQuery } from "../../overview-testing";

import { AttentionCard } from "./attention-card";

const mocks = vi.hoisted(() => ({ occupancy: vi.fn(), overview: vi.fn() }));

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  fetchRead: (await import("@/shared/read-testing")).createFetchRead({
    "/occupancy": mocks.occupancy,
    "/overview": mocks.overview,
  }),
}));

const WITHOUT_SEAT = {
  type: "PASSENGERS_WITHOUT_SEAT",
  severity: "critical",
  eventDayId: "saturday",
  dayLabel: "Dia 2",
  withoutSeat: 12,
};
const PENDING = { type: "PENDING_PAYMENTS", severity: "warning", count: 3, amount: "360.00" };

function mockAlerts(alerts: unknown[]) {
  mocks.overview.mockResolvedValue({ congregations: buildCongregations([50]), alerts });
}

function setup() {
  const onAddBus = vi.fn();
  const onShowWithoutSeat = vi.fn();
  const { client } = renderWithQuery(
    <AttentionCard event={EVENT} canAddBus onAddBus={onAddBus} onShowWithoutSeat={onShowWithoutSeat} />,
  );

  return { client, onAddBus, onShowWithoutSeat };
}

describe("AttentionCard", () => {
  beforeEach(() => {
    mocks.occupancy.mockResolvedValue({ days: [FULL_SATURDAY] });
    mockAlerts([WITHOUT_SEAT, PENDING]);
  });

  it("lista as pendências, com o total e as ações ligadas a cada uma", async () => {
    const { onAddBus, onShowWithoutSeat } = setup();

    expect(await screen.findAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("2")).toHaveAttribute("data-severity", "critical");
    const region = screen.getByRole("region", { name: "Precisa da sua atenção" });

    const addBus = screen.getByRole("button", { name: "Adicionar ônibus" });
    expect(addBus).toHaveAccessibleDescription("12 passageiros sem poltrona no sábado");
    fireEvent.click(addBus);
    expect(onAddBus).toHaveBeenCalledWith("saturday", { current: region });

    fireEvent.click(screen.getByRole("button", { name: "Ver passageiros" }));
    expect(onShowWithoutSeat).toHaveBeenCalledWith(FULL_SATURDAY, { current: region });

    expect(screen.getByRole("link", { name: "Ver pendentes" })).toHaveAccessibleDescription("3 pagamentos pendentes");
  });

  it("diz que está tudo em dia sem pendências", async () => {
    mockAlerts([]);
    setup();

    expect(await screen.findByText("Tudo em dia")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("mostra as pendências mesmo com a ocupação fora do ar", async () => {
    mocks.occupancy.mockRejectedValue(new Error("Falha de rede"));
    setup();

    expect(await screen.findByText("12 passageiros sem poltrona no sábado")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ver passageiros" })).not.toBeInTheDocument();
  });

  it("não esconde as pendências enquanto a ocupação é tentada de novo", async () => {
    mocks.occupancy.mockRejectedValue(new Error("Falha de rede"));
    const { client } = setup();
    await screen.findByText("12 passageiros sem poltrona no sábado");
    mocks.occupancy.mockReturnValue(new Promise(() => {}));

    act(() => {
      void client.refetchQueries({ queryKey: queryKeys.buses.all });
    });

    await waitFor(() => expect(client.isFetching({ queryKey: queryKeys.buses.all })).toBe(1));
    expect(screen.getByText("12 passageiros sem poltrona no sábado")).toBeInTheDocument();
  });

  it("contém a falha e se recupera, sem perder o foco", async () => {
    mocks.overview.mockRejectedValueOnce(new Error("Falha de rede"));
    setup();

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar as pendências");
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(screen.getByRole("region", { name: "Precisa da sua atenção" })).toHaveFocus();
    expect(await screen.findAllByRole("listitem")).toHaveLength(2);
  });
});
