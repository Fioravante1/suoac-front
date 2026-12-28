import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { CONGREGATION_DASHBOARD, renderWithQuery } from "../../overview-testing";

import { CongregationKpis } from "./congregation-kpis";

const mocks = vi.hoisted(() => ({ dashboard: vi.fn() }));

vi.mock("../../api/congregation-dashboard/congregation-dashboard-query", () => ({
  fetchCongregationDashboard: mocks.dashboard,
}));

beforeEach(() => {
  vi.clearAllMocks();
});

it("mostra os quatro indicadores da congregação", async () => {
  mocks.dashboard.mockResolvedValue(CONGREGATION_DASHBOARD);
  renderWithQuery(<CongregationKpis eventId="event-1" congregationId="g1" hasFreeSeats />);

  expect(await screen.findByText("78%")).toBeInTheDocument();
  expect(screen.getByRole("group", { name: "Inscritos" })).toHaveTextContent("64");
  expect(screen.getByRole("group", { name: "Em aberto" })).toHaveTextContent("14");
  expect(screen.getByRole("group", { name: "Lugares livres" })).toHaveTextContent("24no sábado, no circuito");
  expect(mocks.dashboard).toHaveBeenCalledWith("event-1", "g1");
});

it("oferece nova tentativa quando a consulta falha", async () => {
  mocks.dashboard.mockRejectedValueOnce(new Error("Falha de rede")).mockResolvedValue(CONGREGATION_DASHBOARD);
  renderWithQuery(<CongregationKpis eventId="event-1" congregationId="g1" hasFreeSeats />);

  fireEvent.click(await screen.findByRole("button", { name: "Tentar novamente: Pago" }));

  expect(await screen.findByText("78%")).toBeInTheDocument();
});
