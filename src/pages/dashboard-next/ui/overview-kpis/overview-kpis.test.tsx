import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { routes } from "@/shared/config";

import {
  EVENT,
  buildCongregations,
  buildOccupancyDay,
  mockPanelDesktop,
  renderWithQuery,
} from "../../overview-testing";

import { OverviewKpis } from "./overview-kpis";

const mocks = vi.hoisted(() => ({ occupancy: vi.fn(), stats: vi.fn(), overview: vi.fn() }));

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  fetchRead: (await import("@/shared/read-testing")).createFetchRead({
    "/occupancy": mocks.occupancy,
    "/stats": mocks.stats,
    "/overview": mocks.overview,
  }),
}));

describe("OverviewKpis", () => {
  beforeEach(() => {
    mocks.occupancy.mockResolvedValue({ days: [buildOccupancyDay("friday", [23])] });
    mocks.stats.mockResolvedValue({ totalPassengers: 42, totalExpected: "1000.00", totalReceived: "670.00" });
    mocks.overview.mockResolvedValue({ congregations: buildCongregations([67, null]), alerts: [] });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("leva à tela de cada assunto no celular e no tablet", async () => {
    mockPanelDesktop(false);
    renderWithQuery(<OverviewKpis event={EVENT} />);

    expect(await screen.findByRole("link", { name: /Passageiros inscritos.*42/ })).toHaveAttribute(
      "href",
      routes.eventEnrollments(EVENT.id),
    );
    expect(await screen.findByText("1 de 2 congregações")).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: /Ocupação média.*50%/ })).toHaveAttribute("href", routes.buses);
    expect(screen.getByRole("link", { name: /Recebido/ })).toHaveAttribute("href", routes.financial);
    expect(screen.getByRole("link", { name: /Inscrições/ })).toHaveAttribute("href", routes.congregations);
  });

  it("só informa no desktop", async () => {
    mockPanelDesktop(true);
    renderWithQuery(<OverviewKpis event={EVENT} />);

    expect(await screen.findByText("42")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("a falha de uma consulta não esconde os outros indicadores", async () => {
    mocks.occupancy.mockRejectedValue(new Error("Falha de rede"));
    mocks.overview.mockRejectedValue(new Error("Falha de rede"));
    renderWithQuery(<OverviewKpis event={EVENT} />);

    expect(await screen.findByRole("button", { name: "Tentar novamente: Ocupação média" })).toBeInTheDocument();
    expect(await screen.findByText("42")).toBeInTheDocument();
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });
});
