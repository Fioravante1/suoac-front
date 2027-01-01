import { useRef, type RefObject } from "react";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EVENT_STATUSES } from "@/entities/event";
import { queryKeys } from "@/shared/api";
import { ModalNext } from "@/shared/ui/modal-next";

import { EVENT, FULL_SATURDAY, buildCongregations, renderWithQuery } from "../../overview-testing";

import { DashboardNextPage } from "./dashboard-next-page";

interface OccupancyCardProps {
  eventId: string;
  canAddBus: boolean;
  onSelectBus: (busId: string, sectionRef: RefObject<HTMLElement | null>) => void;
}

interface BoardingModalProps {
  event: { id: string };
  initialBusId: string;
  onClose: () => void;
}

const mocks = vi.hoisted(() => ({
  occupancy: vi.fn(),
  stats: vi.fn(),
  overview: vi.fn(),
  useSelectedEvent: vi.fn(),
  useAuthPermissions: vi.fn(),
}));

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  fetchRead: (await import("@/shared/read-testing")).createFetchRead({
    "/occupancy": mocks.occupancy,
    "/stats": mocks.stats,
    "/overview": mocks.overview,
  }),
}));
vi.mock("@/features/select-event", () => ({ useSelectedEvent: mocks.useSelectedEvent }));
vi.mock("@/shared/auth", () => ({ useAuthPermissions: mocks.useAuthPermissions }));
vi.mock("@/features/event/add-buses", () => ({
  AddBusesModal: ({ open, initialDayId }: { open: boolean; initialDayId?: string }) =>
    open && <div role="dialog" aria-label={`Adicionar ônibus: ${initialDayId ?? "todos os dias"}`} />,
}));
vi.mock("@/widgets/bus-boarding-modal", () => ({
  BusBoardingModal: ({ event, initialBusId, onClose }: BoardingModalProps) => (
    <ModalNext open title={`Embarque: ${event.id}, ${initialBusId}`} onClose={onClose}>
      <button type="button" onClick={onClose}>
        Fechar embarque
      </button>
    </ModalNext>
  ),
}));
vi.mock("@/widgets/bus-occupancy", () => ({
  BusOccupancyCard: ({ eventId, canAddBus, onSelectBus }: OccupancyCardProps) => {
    const sectionRef = useRef<HTMLElement>(null);

    return (
      <section ref={sectionRef} tabIndex={-1} aria-label="Ocupação">
        <p>
          Ocupação de {eventId}, {canAddBus ? "com" : "sem"} cadastro
        </p>
        <button type="button" onClick={() => onSelectBus("bus-2", sectionRef)}>
          Abrir ônibus 2
        </button>
      </section>
    );
  },
  WithoutSeatDialog: ({ day, onAddBus }: { day: { id: string }; onAddBus: () => void }) => (
    <div role="dialog" aria-label={`Sem poltrona: ${day.id}`}>
      <button type="button" onClick={onAddBus}>
        Adicionar pela lista
      </button>
    </div>
  ),
}));

vi.mock("../congregation-overview", () => ({
  CongregationOverview: ({ congregationId, isAssistant }: { congregationId: string; isAssistant: boolean }) => (
    <p>
      Congregação {congregationId}, {isAssistant ? "assistente" : "coordenador"}
    </p>
  ),
}));

const ALERT = {
  type: "PASSENGERS_WITHOUT_SEAT",
  severity: "critical",
  eventDayId: "saturday",
  dayLabel: "Dia 2",
  withoutSeat: 12,
};

describe("DashboardNextPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useSelectedEvent.mockReturnValue({ event: EVENT });
    mocks.useAuthPermissions.mockReturnValue({ isCircuitUser: true, userRole: "CIRCUIT_COORDINATOR" });
    mocks.occupancy.mockResolvedValue({ days: [FULL_SATURDAY] });
    mocks.stats.mockResolvedValue({ totalPassengers: 42, totalExpected: "1000.00", totalReceived: "670.00" });
    mocks.overview.mockResolvedValue({ congregations: buildCongregations([67]), alerts: [ALERT] });
  });

  it("monta os blocos com o evento selecionado e acompanha a troca", async () => {
    const { rerender } = renderWithQuery(<DashboardNextPage />);

    expect(await screen.findByText("42")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Visão geral" })).toBeInTheDocument();
    expect(screen.getByText("Ocupação de event-1, com cadastro")).toBeInTheDocument();

    mocks.stats.mockResolvedValue({ totalPassengers: 77, totalExpected: "1000.00", totalReceived: "670.00" });
    mocks.useSelectedEvent.mockReturnValue({ event: { ...EVENT, id: "event-2" } });
    rerender(<DashboardNextPage />);

    expect(screen.getByText("Ocupação de event-2, com cadastro")).toBeInTheDocument();
    expect(await screen.findByText("77")).toBeInTheDocument();
    expect(screen.queryByText("42")).not.toBeInTheDocument();
    expect(mocks.stats).toHaveBeenLastCalledWith("/api/events/event-2/stats");
    expect(mocks.overview).toHaveBeenLastCalledWith("/api/events/event-2/overview");
  });

  it("avisa a congregação de que não há evento, e deixa o carregando e o do circuito para o shell", () => {
    const congregation = { isCircuitUser: false, userRole: "CONGREGATION_ASSISTANT", userCongregationId: "c1" };
    mocks.useAuthPermissions.mockReturnValue(congregation);
    mocks.useSelectedEvent.mockReturnValue({ event: null });
    const { container, rerender } = renderWithQuery(<DashboardNextPage />);

    expect(screen.getByRole("main")).toContainElement(screen.getByRole("heading", { name: "Nenhum evento ativo" }));
    expect(screen.getByRole("heading", { level: 1, name: "Visão geral" })).toBeInTheDocument();

    mocks.useSelectedEvent.mockReturnValue({ event: undefined });
    rerender(<DashboardNextPage />);
    expect(container).toBeEmptyDOMElement();

    mocks.useSelectedEvent.mockReturnValue({ event: null });
    mocks.useAuthPermissions.mockReturnValue({ isCircuitUser: true, userRole: "CIRCUIT_COORDINATOR" });
    rerender(<DashboardNextPage />);
    expect(container).toBeEmptyDOMElement();
  });

  it("não mostra nada fora do shell, nem ao papel da congregação sem congregação", () => {
    mocks.useSelectedEvent.mockReturnValue(null);
    const { container, rerender } = renderWithQuery(<DashboardNextPage />);
    expect(container).toBeEmptyDOMElement();

    mocks.useSelectedEvent.mockReturnValue({ event: EVENT });
    mocks.useAuthPermissions.mockReturnValue({
      isCircuitUser: false,
      userRole: "CONGREGATION_COORDINATOR",
      userCongregationId: null,
    });
    rerender(<DashboardNextPage />);

    expect(container).toBeEmptyDOMElement();
  });

  it.each([
    ["CONGREGATION_COORDINATOR", "Congregação g1, coordenador"],
    ["CONGREGATION_ASSISTANT", "Congregação g1, assistente"],
  ])("mostra a da própria congregação para %s, sem as consultas do circuito", (userRole, expected) => {
    mocks.useAuthPermissions.mockReturnValue({
      isCircuitUser: false,
      isCongregationAssistant: userRole === "CONGREGATION_ASSISTANT",
      userRole,
      userCongregationId: "g1",
    });
    renderWithQuery(<DashboardNextPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Visão geral" })).toBeInTheDocument();
    expect(screen.getByText(expected)).toBeInTheDocument();
    expect(mocks.overview).not.toHaveBeenCalled();
    expect(mocks.stats).not.toHaveBeenCalled();
    expect(mocks.occupancy).not.toHaveBeenCalled();
  });

  it("a falha da visão geral não derruba os outros blocos", async () => {
    mocks.overview.mockRejectedValue(new Error("Falha de rede"));
    renderWithQuery(<DashboardNextPage />);

    expect(await screen.findByText("Não foi possível carregar as pendências")).toBeInTheDocument();
    expect(screen.getByText("Não foi possível carregar os pagamentos")).toBeInTheDocument();
    expect(await screen.findByText("42")).toBeInTheDocument();
    expect(screen.getByText("Ocupação de event-1, com cadastro")).toBeInTheDocument();
  });

  it("abre o cadastro no dia da pendência", async () => {
    renderWithQuery(<DashboardNextPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Adicionar ônibus" }));

    expect(screen.getByRole("dialog", { name: "Adicionar ônibus: saturday" })).toBeInTheDocument();
  });

  it("vai da lista de quem está sem poltrona ao cadastro do mesmo dia", async () => {
    renderWithQuery(<DashboardNextPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Ver passageiros" }));

    const list = screen.getByRole("dialog", { name: "Sem poltrona: saturday" });
    fireEvent.click(within(list).getByRole("button", { name: "Adicionar pela lista" }));

    expect(screen.queryByRole("dialog", { name: /Sem poltrona/ })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Adicionar ônibus: saturday" })).toBeInTheDocument();
  });

  it("abre o embarque do ônibus escolhido e devolve o foco ao botão ao fechar", async () => {
    renderWithQuery(<DashboardNextPage />);
    const opener = screen.getByRole("button", { name: "Abrir ônibus 2" });
    opener.focus();

    fireEvent.click(opener);
    const boarding = screen.getByRole("dialog", { name: "Embarque: event-1, bus-2" });
    fireEvent.click(within(boarding).getByText("Fechar embarque"));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it("devolve o foco ao bloco quando o ônibus aberto saiu do filtro", async () => {
    renderWithQuery(<DashboardNextPage />);
    const opener = screen.getByRole("button", { name: "Abrir ônibus 2" });
    opener.focus();
    fireEvent.click(opener);
    opener.remove();

    fireEvent.click(screen.getByText("Fechar embarque"));

    await Promise.resolve();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Ocupação" })).toHaveFocus();
  });

  it("fecha o que estava aberto quando o evento muda", async () => {
    const { rerender } = renderWithQuery(<DashboardNextPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Ver passageiros" }));
    fireEvent.click(screen.getByRole("button", { name: "Abrir ônibus 2" }));

    mocks.useSelectedEvent.mockReturnValue({ event: { ...EVENT, id: "event-2" } });
    rerender(<DashboardNextPage />);

    expect(await screen.findByText("Ocupação de event-2, com cadastro")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("não oferece ônibus no evento finalizado", async () => {
    mocks.useSelectedEvent.mockReturnValue({ event: { ...EVENT, status: EVENT_STATUSES.FINISHED } });
    renderWithQuery(<DashboardNextPage />);

    expect(await screen.findByText("12 passageiros sem poltrona no sábado")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Adicionar ônibus" })).not.toBeInTheDocument();
    expect(screen.getByText("Ocupação de event-1, sem cadastro")).toBeInTheDocument();
  });

  it("atualiza indicadores e pendências quando outra tela invalida o painel", async () => {
    const { client } = renderWithQuery(<DashboardNextPage />);
    await screen.findByText("12 passageiros sem poltrona no sábado");
    mocks.stats.mockResolvedValue({ totalPassengers: 43, totalExpected: "1000.00", totalReceived: "670.00" });
    mocks.overview.mockResolvedValue({ congregations: buildCongregations([67]), alerts: [] });

    await act(() => client.invalidateQueries({ queryKey: queryKeys.dashboard.all }));

    expect(await screen.findByText("43")).toBeInTheDocument();
    expect(await screen.findByText("Tudo em dia")).toBeInTheDocument();
  });
});
