import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EVENT_DAY_STATUSES, EVENT_STATUSES, EVENT_TYPES, type Event } from "@/entities/event";
import { createQueryClient } from "@/shared/api";

import { EventFormModal } from "./event-form-modal";

const mocks = vi.hoisted(() => ({
  createEventAction: vi.fn(),
  publishEventAction: vi.fn(),
  updateEventAction: vi.fn(),
  addEventDayAction: vi.fn(),
  removeEventDayAction: vi.fn(),
  updateEventDayAction: vi.fn(),
  cancelEventDayAction: vi.fn(),
  cancelEventAction: vi.fn(),
  deleteEventAction: vi.fn(),
  fetchEvent: vi.fn(),
  fetchCongregations: vi.fn(),
  fetchFinancialSummary: vi.fn(),
  isCoordinator: true,
}));

vi.mock("../../api", () => ({
  createEventAction: mocks.createEventAction,
  publishEventAction: mocks.publishEventAction,
  updateEventAction: mocks.updateEventAction,
  addEventDayAction: mocks.addEventDayAction,
  removeEventDayAction: mocks.removeEventDayAction,
  updateEventDayAction: mocks.updateEventDayAction,
  cancelEventDayAction: mocks.cancelEventDayAction,
  cancelEventAction: mocks.cancelEventAction,
  deleteEventAction: mocks.deleteEventAction,
}));
vi.mock("@/entities/event", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/event")>()),
  eventDetailOptions: (id: string) => ({ queryKey: ["suoac", "events", "detail", id], queryFn: mocks.fetchEvent }),
}));
vi.mock("@/entities/congregation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/congregation")>()),
  congregationSelectOptions: (circuitId: string) => ({
    queryKey: ["suoac", "congregations", "select", circuitId],
    queryFn: mocks.fetchCongregations,
  }),
}));
vi.mock("@/entities/event-passenger", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/event-passenger")>()),
  financialSummaryOptions: (eventId: string) => ({
    queryKey: ["suoac", "financial-summary", "detail", eventId],
    queryFn: mocks.fetchFinancialSummary,
  }),
}));
vi.mock("@/shared/auth", () => ({
  redirectOnAuthError: () => false,
  useAuthPermissions: () => ({ userCircuitId: "circuit-1", isCircuitCoordinator: mocks.isCoordinator }),
}));
vi.mock("@/shared/ui/toast", () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));

function buildEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: "event-1",
    title: "Congresso 2026",
    type: EVENT_TYPES.REGIONAL_CONVENTION,
    ticketPrice: "40.00",
    status: EVENT_STATUSES.OPEN,
    registrationDeadline: "2026-10-13T02:59:59.999Z",
    paymentDeadline: "2026-10-20T02:59:59.999Z",
    venue: "Salão de Assembleias",
    address: null,
    city: null,
    state: null,
    observations: null,
    circuitId: "circuit-1",
    createdById: "user-1",
    createdAt: "2026-10-01T00:00:00.000Z",
    updatedAt: "2026-10-01T00:00:00.000Z",
    days: [
      {
        id: "day-1",
        dayNumber: 1,
        date: "2026-10-23T00:00:00.000Z",
        label: "Dia 1",
        departureTime: "06:00",
        returnTime: "18:00",
        status: EVENT_DAY_STATUSES.ACTIVE,
        eventId: "event-1",
      },
      {
        id: "day-2",
        dayNumber: 2,
        date: "2026-10-24T00:00:00.000Z",
        label: "Dia 2",
        departureTime: "06:00",
        returnTime: "18:00",
        status: EVENT_DAY_STATUSES.ACTIVE,
        eventId: "event-1",
      },
    ],
    ...overrides,
  };
}

function renderModal(event: Event | null) {
  const onClose = vi.fn();
  const onSaved = vi.fn();
  const client = createQueryClient();
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }

  render(<EventFormModal open event={event} onClose={onClose} onSaved={onSaved} />, { wrapper: Wrapper });

  return { onClose, onSaved };
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function fillCreateForm() {
  type("Nome do evento", "Assembleia de Circuito");
  type("Local", "Salão de Assembleias");
  type("Data do dia 1", "2026-10-23");
  type("Valor por dia (R$)", "40");
  type("Inscrições até", "2026-10-12");
  type("Pagamento até", "2026-10-19");
}

describe("EventFormModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isCoordinator = true;
    mocks.fetchEvent.mockResolvedValue(buildEvent({ status: EVENT_STATUSES.DRAFT }));
    mocks.fetchCongregations.mockResolvedValue({
      data: [
        {
          id: "c-1",
          name: "Jardim das Flores",
          code: "31245",
          email: null,
          city: "Campinas",
          circuitId: "circuit-1",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        {
          id: "c-2",
          name: "São José",
          code: "48900",
          email: null,
          city: "Paulínia",
          circuitId: "circuit-1",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      meta: { total: 2, page: 1, limit: 100, totalPages: 1 },
    });
    mocks.fetchFinancialSummary.mockResolvedValue({
      eventId: "event-1",
      eventTitle: "Congresso 2026",
      ticketPrice: "40.00",
      totals: {
        totalPassengers: 38,
        totalExpected: "1520.00",
        totalReceived: "1520.00",
        totalPending: "0.00",
        byStatus: { paid: 38, partial: 0, pending: 0, exempt: 0 },
      },
      congregations: [
        {
          congregationId: "c-1",
          congregationName: "Jardim das Flores",
          totalPassengers: 38,
          totalExpected: "1520.00",
          totalReceived: "1520.00",
          totalPending: "0.00",
          byStatus: { paid: 38, partial: 0, pending: 0, exempt: 0 },
        },
      ],
    });
  });

  it("não renderiza fechado", () => {
    render(<EventFormModal open={false} event={null} onClose={vi.fn()} />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  describe("criando", () => {
    it("abre o formulário novo com a prévia, o checklist e as ações de criação", () => {
      renderModal(null);

      const dialog = screen.getByRole("dialog", { name: "Novo evento" });

      expect(within(dialog).getByRole("radio", { name: "Assembleia de circuito" })).toBeEnabled();
      expect(within(dialog).getByRole("button", { name: "Salvar rascunho" })).toBeInTheDocument();
      expect(within(dialog).getByRole("button", { name: "Publicar e abrir inscrições" })).toBeInTheDocument();
      expect(within(dialog).getByRole("complementary", { name: "Prévia do evento" })).toBeInTheDocument();
      expect(within(dialog).getByText("Pronto para publicar")).toBeInTheDocument();
      expect(within(dialog).getAllByText("Em breve")).toHaveLength(4);
      expect(within(dialog).queryByRole("region", { name: "Zona de risco" })).not.toBeInTheDocument();
    });

    it("permite escolher congregações ao desligar o interruptor geral e envia a seleção parcial", async () => {
      mocks.createEventAction.mockResolvedValue({ success: true, data: buildEvent({ status: EVENT_STATUSES.DRAFT }) });
      const { onClose } = renderModal(null);
      fillCreateForm();

      fireEvent.click(screen.getByRole("switch", { name: "Todas as congregações participam" }));

      const saoJose = await screen.findByRole("checkbox", { name: /São José/ });
      expect(saoJose).toBeChecked();

      fireEvent.click(saoJose);
      expect(saoJose).not.toBeChecked();

      const preview = screen.getByRole("complementary", { name: "Prévia do evento" });
      await waitFor(() => expect(within(preview).getByText("Visível para 1 de 2 congregações")).toBeInTheDocument());

      fireEvent.click(screen.getByRole("button", { name: "Salvar rascunho" }));

      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(mocks.createEventAction).toHaveBeenCalledWith(
        "circuit-1",
        expect.objectContaining({
          allCongregations: false,
          congregationIds: ["c-1"],
        }),
      );
    });

    it("impede salvar quando todas as congregações são desmarcadas", async () => {
      renderModal(null);
      fillCreateForm();

      fireEvent.click(screen.getByRole("switch", { name: "Todas as congregações participam" }));
      await screen.findByRole("checkbox", { name: /São José/ });

      fireEvent.click(screen.getByRole("button", { name: "Desmarcar todas" }));
      fireEvent.click(screen.getByRole("button", { name: "Salvar rascunho" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Marque pelo menos uma congregação. Para todas participarem, ligue a opção acima.",
      );
      expect(mocks.createEventAction).not.toHaveBeenCalled();
    });

    it("valida durante a digitação, com o erro no campo", async () => {
      renderModal(null);

      type("Nome do evento", "A");

      expect(await screen.findByText("Informe pelo menos 2 caracteres.")).toBeInTheDocument();
      expect(screen.getByLabelText("Nome do evento")).toHaveAttribute("aria-invalid", "true");
    });

    it("atualiza a prévia enquanto se digita", async () => {
      renderModal(null);

      type("Nome do evento", "Assembleia de Circuito");

      const preview = screen.getByRole("complementary", { name: "Prévia do evento" });

      await waitFor(() => expect(within(preview).getByText("Assembleia de Circuito")).toBeInTheDocument());
    });

    it("publica: cria o evento e abre as inscrições", async () => {
      mocks.createEventAction.mockResolvedValue({ success: true, data: buildEvent({ status: EVENT_STATUSES.DRAFT }) });
      mocks.publishEventAction.mockResolvedValue({ success: true, data: buildEvent() });
      const { onClose, onSaved } = renderModal(null);
      fillCreateForm();

      fireEvent.click(screen.getByRole("button", { name: "Publicar e abrir inscrições" }));

      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(mocks.createEventAction).toHaveBeenCalledWith(
        "circuit-1",
        expect.objectContaining({ type: "ASSEMBLY", title: "Assembleia de Circuito", ticketPrice: "40" }),
      );
      expect(mocks.publishEventAction).toHaveBeenCalledWith("event-1");
      expect(onSaved).toHaveBeenCalled();
    });

    it("leva o 422 da API ao campo e mantém o que foi digitado, sem fechar", async () => {
      mocks.createEventAction.mockResolvedValue({
        success: false,
        error: "O valor por dia é alto demais.",
        status: 422,
        field: "ticketPrice",
      });
      const { onClose } = renderModal(null);
      fillCreateForm();

      fireEvent.click(screen.getByRole("button", { name: "Salvar rascunho" }));

      expect(await screen.findByText("O valor por dia é alto demais.")).toBeInTheDocument();
      expect(screen.getByLabelText("Valor por dia (R$)")).toHaveValue("40");
      expect(screen.getByLabelText("Nome do evento")).toHaveValue("Assembleia de Circuito");
      expect(onClose).not.toHaveBeenCalled();
    });

    it("mostra a data repetida do 409 na lista de dias", async () => {
      mocks.createEventAction.mockResolvedValue({
        success: false,
        error: "Já existe um dia nesta data.",
        status: 409,
        field: "date",
      });
      renderModal(null);
      fillCreateForm();

      fireEvent.click(screen.getByRole("button", { name: "Salvar rascunho" }));

      expect(await screen.findByText("Já existe um dia nesta data.")).toBeInTheDocument();
    });

    it("as setas do tipo não apagam os dias: passam por cima da assembleia quando ela cortaria dias", async () => {
      renderModal(null);
      fireEvent.click(screen.getByRole("radio", { name: "Congresso regional" }));
      fireEvent.click(screen.getByRole("button", { name: "Adicionar dia" }));
      fireEvent.click(screen.getByRole("button", { name: "Adicionar dia" }));
      await act(async () => {});
      expect(screen.getAllByLabelText(/^Data do dia/)).toHaveLength(3);

      fireEvent.keyDown(screen.getByRole("radio", { checked: true }), { key: "ArrowLeft" });
      await act(async () => {});

      expect(screen.getByRole("radio", { name: "Outro" })).toHaveAttribute("aria-checked", "true");
      expect(screen.getAllByLabelText(/^Data do dia/)).toHaveLength(3);
    });

    it("fecha direto quando nada foi digitado", () => {
      const { onClose } = renderModal(null);

      fireEvent.click(screen.getByRole("button", { name: "Fechar" }));

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("pede confirmação ao fechar com alterações não salvas", async () => {
      const { onClose } = renderModal(null);
      type("Nome do evento", "Assembleia");
      // O formulário marca a alteração depois da validação assíncrona do campo.
      await act(async () => {});

      fireEvent.click(screen.getByRole("button", { name: "Fechar" }));

      const confirm = await screen.findByRole("dialog", { name: "Descartar alterações?" });
      expect(onClose).not.toHaveBeenCalled();

      fireEvent.click(within(confirm).getByRole("button", { name: "Continuar editando" }));
      await waitFor(() =>
        expect(screen.queryByRole("dialog", { name: "Descartar alterações?" })).not.toBeInTheDocument(),
      );
      expect(screen.getByLabelText("Nome do evento")).toHaveValue("Assembleia");

      fireEvent.keyDown(screen.getByRole("dialog", { name: "Novo evento" }), { key: "Escape" });
      fireEvent.click(await screen.findByRole("button", { name: "Descartar" }));

      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe("editando", () => {
    it("mostra o tipo só para leitura e os dados do evento", () => {
      renderModal(buildEvent());

      const dialog = screen.getByRole("dialog", { name: "Editar evento" });

      expect(within(dialog).getByRole("radio", { name: "Congresso regional" })).toBeDisabled();
      expect(within(dialog).getByLabelText("Nome do evento")).toHaveValue("Congresso 2026");
      expect(within(dialog).getByLabelText("Inscrições até")).toHaveValue("2026-10-12");
      expect(within(dialog).getByLabelText("Data do dia 2")).toHaveValue("2026-10-24");
      expect(within(dialog).getByRole("button", { name: "Salvar alterações" })).toBeInTheDocument();
      expect(within(dialog).getByRole("button", { name: "Descartar" })).toBeInTheDocument();
    });

    it("trava os prazos do evento aberto para o assistente e some com a zona de risco", () => {
      mocks.isCoordinator = false;
      renderModal(buildEvent());

      expect(screen.getByLabelText("Inscrições até")).toBeDisabled();
      expect(screen.getByLabelText("Pagamento até")).toBeDisabled();
      expect(screen.getAllByText(/Só o Coordenador do arranjo de ônibus no circuito altera este prazo/)).toHaveLength(
        2,
      );
      expect(screen.getByLabelText("Nome do evento")).toBeEnabled();
      expect(screen.queryByRole("region", { name: "Zona de risco" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Cancelar dia" })).not.toBeInTheDocument();
    });

    it("com as inscrições encerradas, só as observações se editam e não há zona de risco", async () => {
      renderModal(buildEvent({ status: EVENT_STATUSES.CLOSED, allCongregations: false, congregationIds: ["c-1"] }));

      expect(screen.getByLabelText("Nome do evento")).toBeDisabled();
      expect(screen.getByLabelText("Valor por dia (R$)")).toBeDisabled();
      expect(screen.getByLabelText("Observações (opcional)")).toBeEnabled();
      expect(screen.getByRole("switch", { name: "Todas as congregações participam" })).toBeDisabled();
      expect(await screen.findByRole("checkbox", { name: /Jardim das Flores/ })).toBeDisabled();
      expect(screen.queryByRole("region", { name: "Zona de risco" })).not.toBeInTheDocument();
    });

    it("salva só o que mudou e fecha", async () => {
      mocks.updateEventAction.mockResolvedValue({ success: true, data: buildEvent() });
      const { onClose } = renderModal(buildEvent());

      type("Nome do evento", "Congresso 2026 (Campinas)");
      fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(mocks.updateEventAction).toHaveBeenCalledWith("event-1", { title: "Congresso 2026 (Campinas)" });
    });

    it("cancela o evento aberto, com confirmação, para o Coordenador do arranjo de ônibus no circuito", async () => {
      mocks.cancelEventAction.mockResolvedValue({
        success: true,
        data: buildEvent({ status: EVENT_STATUSES.CANCELLED }),
      });
      const { onClose } = renderModal(buildEvent());

      fireEvent.click(
        within(screen.getByRole("region", { name: "Zona de risco" })).getByRole("button", { name: "Cancelar evento" }),
      );
      const confirm = await screen.findByRole("dialog", { name: "Cancelar evento?" });
      expect(mocks.cancelEventAction).not.toHaveBeenCalled();

      fireEvent.click(within(confirm).getByRole("button", { name: "Cancelar evento" }));

      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(mocks.cancelEventAction).toHaveBeenCalledWith("event-1");
    });

    it("mostra no diálogo a recusa do cancelamento e mantém o formulário aberto", async () => {
      mocks.cancelEventAction.mockResolvedValue({ success: false, error: "Sem permissão.", status: 403 });
      const { onClose } = renderModal(buildEvent());

      fireEvent.click(
        within(screen.getByRole("region", { name: "Zona de risco" })).getByRole("button", { name: "Cancelar evento" }),
      );
      const confirm = await screen.findByRole("dialog", { name: "Cancelar evento?" });
      fireEvent.click(within(confirm).getByRole("button", { name: "Cancelar evento" }));

      expect(await within(confirm).findByRole("alert")).toHaveTextContent("Sem permissão.");
      expect(onClose).not.toHaveBeenCalled();
    });

    it("exclui o rascunho com confirmação, para o assistente também", async () => {
      mocks.isCoordinator = false;
      mocks.deleteEventAction.mockResolvedValue({ success: true, data: undefined });
      const { onClose } = renderModal(buildEvent({ status: EVENT_STATUSES.DRAFT }));

      fireEvent.click(screen.getByRole("button", { name: "Excluir rascunho" }));
      const confirm = await screen.findByRole("dialog", { name: "Excluir rascunho?" });
      fireEvent.click(within(confirm).getByRole("button", { name: "Excluir rascunho" }));

      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(mocks.deleteEventAction).toHaveBeenCalledWith("event-1");
    });

    it("avisa no cancelamento do dia quando é o último dia ativo", async () => {
      const event = buildEvent();
      renderModal({ ...event, days: [{ ...event.days![0] }] });

      fireEvent.click(screen.getByRole("button", { name: "Cancelar dia" }));

      const confirm = await screen.findByRole("dialog", { name: "Cancelar dia?" });
      expect(within(confirm).getByText(/último dia ativo/)).toBeInTheDocument();
    });

    it("cancela um dia que não é o último com o aviso comum", async () => {
      mocks.cancelEventDayAction.mockResolvedValue({ success: true, data: { id: "day-1" } });
      renderModal(buildEvent());

      fireEvent.click(screen.getAllByRole("button", { name: "Cancelar dia" })[0]);
      const confirm = await screen.findByRole("dialog", { name: "Cancelar dia?" });
      expect(within(confirm).queryByText(/último dia ativo/)).not.toBeInTheDocument();

      fireEvent.click(within(confirm).getByRole("button", { name: "Cancelar dia" }));

      await waitFor(() => expect(mocks.cancelEventDayAction).toHaveBeenCalledWith("day-1"));
      expect(await screen.findByText("Cancelado")).toBeInTheDocument();
    });

    it("trava congregações com inscritos ao editar evento aberto e mantém a trava ao desmarcar todas", async () => {
      renderModal(buildEvent({ allCongregations: false, congregationIds: ["c-1", "c-2"] }));

      const lockedCheckbox = await screen.findByRole("checkbox", { name: /Jardim das Flores.*38 inscritos/ });
      expect(lockedCheckbox).toBeDisabled();
      expect(lockedCheckbox).toBeChecked();

      fireEvent.click(screen.getByRole("button", { name: "Desmarcar todas" }));

      expect(lockedCheckbox).toBeChecked();
      expect(screen.getByRole("checkbox", { name: /São José/ })).not.toBeChecked();
    });
  });
});
