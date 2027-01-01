import { fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { routes } from "@/shared/config";

import { buildCongregations, mockPanelDesktop, renderWithQuery } from "../../overview-testing";

import { PaymentRankingCard } from "./payment-ranking-card";

const mocks = vi.hoisted(() => ({ overview: vi.fn() }));

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  fetchRead: (await import("@/shared/read-testing")).createFetchRead({ "/overview": mocks.overview }),
}));

const TWELVE = buildCongregations([100, 95, 90, 85, 80, 70, 60, 50, 40, 30, 20, null]);

function setup(isDesktop: boolean) {
  mockPanelDesktop(isDesktop);
  renderWithQuery(<PaymentRankingCard eventId="event-1" />);
}

describe("PaymentRankingCard", () => {
  beforeEach(() => {
    mocks.overview.mockResolvedValue({ congregations: TWELVE, alerts: [] });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("mostra as 10 primeiras no desktop, com inscritos e situação da lista", async () => {
    setup(true);

    const rows = await screen.findAllByRole("listitem");

    expect(rows).toHaveLength(10);
    expect(rows[0]).toHaveTextContent("1Congregação 110 inscritos100%Finalizada");
    expect(rows[9]).toHaveTextContent("30%Em andamento");
    expect(screen.getByRole("heading", { name: "Ranking de pagamento · 10 primeiras" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver as 12 congregações" })).toHaveAttribute("href", routes.congregations);
  });

  it("não fala em 10 primeiras quando cabem todas, e explica a que não tem valor", async () => {
    mocks.overview.mockResolvedValue({ congregations: buildCongregations([50, null]), alerts: [] });
    setup(true);

    expect(await screen.findByRole("img", { name: "Sem valor a receber" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Ranking de pagamento" })).toBeInTheDocument();
  });

  it("mostra as 5 que menos pagaram no celular e no tablet, com a posição no circuito", async () => {
    setup(false);

    const rows = await screen.findAllByRole("listitem");

    expect(rows.map((row) => row.textContent)).toEqual([
      "11Congregação 1120%",
      "10Congregação 1030%",
      "9Congregação 940%",
      "8Congregação 850%",
      "7Congregação 760%",
    ]);
    expect(screen.getByText("As que menos pagaram até agora")).toBeInTheDocument();
  });

  it("explica o bloco vazio enquanto ninguém se inscreveu", async () => {
    mocks.overview.mockResolvedValue({ congregations: buildCongregations([null, null]), alerts: [] });
    setup(true);

    expect(await screen.findByText("Nada a receber ainda")).toBeInTheDocument();
    expect(screen.getByText(/Quando as congregações inscreverem passageiros/)).toBeInTheDocument();
  });

  it("não promete inscrições futuras quando só há isentos", async () => {
    const exempt = buildCongregations([null]).map((congregation) => ({ ...congregation, passengers: 3 }));
    mocks.overview.mockResolvedValue({ congregations: exempt, alerts: [] });
    setup(false);

    expect(await screen.findByText("Nenhuma congregação tem valor a receber neste evento.")).toBeInTheDocument();
  });

  it("contém a falha e se recupera, sem perder o foco", async () => {
    mocks.overview.mockRejectedValueOnce(new Error("Falha de rede"));
    setup(false);

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar os pagamentos");
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(screen.getByRole("region", { name: "Pagamento por congregação" })).toHaveFocus();
    expect(await screen.findAllByRole("listitem")).toHaveLength(5);
  });
});
