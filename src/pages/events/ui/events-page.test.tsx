import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { EVENT_STATUSES, EVENT_TYPES } from "@/entities/event";
import { fetchEvents } from "@/entities/event/api/event.queries";
import { createEventAction } from "@/features/event/create-event/api";
import { cancelEventAction } from "@/features/event/cancel-event";
import { deleteEventAction } from "@/features/event/delete-event";
import { publishEventAction } from "@/features/event/publish-event";
import { updateEventAction } from "@/features/event/update-event/api";
import { fetchRead, queryKeys } from "@/shared/api";

import { EventsPage } from "./events-page";

const authMock = vi.hoisted(() => ({
  role: "CIRCUIT_COORDINATOR",
  redirect: vi.fn(() => false),
}));

vi.mock("@/shared/auth", async () => {
  const actual = await vi.importActual<typeof import("@/shared/auth")>("@/shared/auth");

  return {
    ...actual,
    redirectOnAuthError: authMock.redirect,
    useAuthPermissions: () => {
      const user = {
        id: "user-1",
        name: "Coordenador",
        email: "coord@test.com",
        role: authMock.role,
        isActive: true,
        circuitId: "circuit-1",
        congregationId: null,
      };

      return {
        user,
        userRole: authMock.role,
        userCircuitId: user.circuitId,
        userCongregationId: user.congregationId,
        isAuthenticated: true,
        isCircuitUser: authMock.role === "CIRCUIT_COORDINATOR" || authMock.role === "CIRCUIT_ASSISTANT",
        isCircuitCoordinator: authMock.role === "CIRCUIT_COORDINATOR",
        isCircuitAssistant: authMock.role === "CIRCUIT_ASSISTANT",
        isCongregationCoordinator: authMock.role === "CONGREGATION_COORDINATOR",
        isCongregationAssistant: authMock.role === "CONGREGATION_ASSISTANT",
      };
    },
  };
});

vi.mock("@/entities/event/api/event.queries", () => ({
  fetchEvents: vi.fn(),
}));

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  fetchRead: vi.fn(),
}));

vi.mock("@/features/enroll-passenger", () => ({
  EnrollPassengerModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="enroll-modal">Modal de inscrição</div> : null,
  useEnrollPassengerMutation: () => ({ mutateAsync: vi.fn() }),
}));

vi.mock("@/features/event/create-event/api", () => ({
  createEventAction: vi.fn(),
}));

vi.mock("@/features/event/publish-event", () => ({
  publishEventAction: vi.fn(),
}));

vi.mock("@/features/event/update-event/api", () => ({
  updateEventAction: vi.fn(),
}));

vi.mock("@/features/event/cancel-event", () => ({
  cancelEventAction: vi.fn(),
}));

vi.mock("@/features/event/delete-event", () => ({
  deleteEventAction: vi.fn(),
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

const fetchEventsMock = vi.mocked(fetchEvents);
const fetchEventMock = vi.mocked(fetchRead);
const createEventActionMock = vi.mocked(createEventAction);
const publishEventActionMock = vi.mocked(publishEventAction);
const updateEventActionMock = vi.mocked(updateEventAction);
const cancelEventActionMock = vi.mocked(cancelEventAction);
const deleteEventActionMock = vi.mocked(deleteEventAction);

const draftEvent = {
  id: "event-1",
  title: "Assembleia SP 2026",
  type: EVENT_TYPES.ASSEMBLY,
  ticketPrice: "25.00",
  status: EVENT_STATUSES.DRAFT,
  registrationDeadline: "2026-06-02T02:59:59.999Z",
  paymentDeadline: "2026-06-16T02:59:59.999Z",
  venue: "Salão Central",
  address: "Rua das Flores, 100",
  city: "São Paulo",
  state: "SP",
  observations: null,
  circuitId: "circuit-1",
  createdById: "user-1",
  createdAt: "2026-05-21T00:00:00.000Z",
  updatedAt: "2026-05-21T00:00:00.000Z",
};

function openActionMenu() {
  fireEvent.click(screen.getByRole("button", { name: /ações/i }));
}

describe("EventsPage", () => {
  afterEach(() => vi.restoreAllMocks());

  beforeEach(() => {
    authMock.role = "CIRCUIT_COORDINATOR";
    fetchEventsMock.mockResolvedValue({
      data: [],
      meta: { total: 0, page: 1, limit: 10, totalPages: 1 },
    });
    fetchEventMock.mockResolvedValue(draftEvent);
    createEventActionMock.mockResolvedValue({ success: true, data: draftEvent });
    publishEventActionMock.mockResolvedValue({
      success: true,
      data: { ...draftEvent, status: EVENT_STATUSES.OPEN },
    });
    updateEventActionMock.mockResolvedValue({ success: true, data: draftEvent });
    deleteEventActionMock.mockResolvedValue({ success: true, data: undefined });
    cancelEventActionMock.mockResolvedValue({
      success: true,
      data: { ...draftEvent, status: EVENT_STATUSES.CANCELLED },
    });
  });

  it("renderiza o heading Eventos", () => {
    render(<EventsPage />, { wrapper: createWrapper() });

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Eventos");
  });

  it("mostra os prazos no dia deles em São Paulo", async () => {
    fetchEventsMock.mockResolvedValue({
      data: [draftEvent],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    expect(await screen.findByText("Inscrições até 01/06/2026")).toBeInTheDocument();
    expect(screen.getByText("Pagamento até 15/06/2026")).toBeInTheDocument();
  });

  it("renderiza o botão de novo evento para papel de circuito", () => {
    render(<EventsPage />, { wrapper: createWrapper() });

    expect(screen.getByRole("button", { name: /novo evento/i })).toBeInTheDocument();
  });

  it("exibe o skeleton enquanto carrega dados", () => {
    fetchEventsMock.mockReturnValue(new Promise(() => undefined));

    render(<EventsPage />, { wrapper: createWrapper() });

    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("publica o rascunho e atualiza o painel", async () => {
    const invalidateQueries = vi.spyOn(QueryClient.prototype, "invalidateQueries");
    fetchEventsMock.mockResolvedValue({
      data: [draftEvent],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    const publishButton = await screen.findByRole("button", { name: /publicar evento/i });
    fireEvent.click(publishButton);

    expect(screen.getByRole("dialog", { name: "Publicar Evento" })).toBeInTheDocument();
    expect(publishEventActionMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() => {
      expect(publishEventActionMock).toHaveBeenCalledWith("event-1");
    });
    await waitFor(() => expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.all }));
  });

  it("oculta ações de escrita para papel de congregação", async () => {
    authMock.role = "CONGREGATION_COORDINATOR";
    fetchEventsMock.mockResolvedValue({
      data: [draftEvent],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    expect(await screen.findByText("Assembleia SP 2026")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /novo evento/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /publicar evento/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /ações/i })).not.toBeInTheDocument();
  });

  it("abre modal de edição via ActionMenu e envia alterações", async () => {
    const invalidateQueries = vi.spyOn(QueryClient.prototype, "invalidateQueries");
    fetchEventsMock.mockResolvedValue({
      data: [draftEvent],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    await screen.findByText("Assembleia SP 2026");
    openActionMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: /editar/i }));

    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Novo título" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() => {
      expect(updateEventActionMock).toHaveBeenCalledWith(
        expect.objectContaining({ id: "event-1", status: EVENT_STATUSES.DRAFT }),
        expect.objectContaining({ title: "Novo título" }),
      );
    });
    await waitFor(() => expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.all }));
  });

  it("exclui o evento via ActionMenu e atualiza o painel", async () => {
    const invalidateQueries = vi.spyOn(QueryClient.prototype, "invalidateQueries");
    fetchEventsMock.mockResolvedValue({
      data: [draftEvent],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    await screen.findByText("Assembleia SP 2026");
    openActionMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: /excluir/i }));

    fireEvent.click(screen.getAllByRole("button", { name: "Excluir" }).at(-1)!);

    await waitFor(() => {
      expect(deleteEventActionMock).toHaveBeenCalledWith("event-1");
    });
    await waitFor(() => expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.all }));
  });

  it("exibe ActionMenu com opção cancelar evento para coordenador em OPEN", async () => {
    fetchEventsMock.mockResolvedValue({
      data: [{ ...draftEvent, status: EVENT_STATUSES.OPEN }],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    await screen.findByText("Assembleia SP 2026");
    openActionMenu();
    expect(screen.getByRole("menuitem", { name: /cancelar evento/i })).toBeInTheDocument();
  });

  it("oculta cancelar evento no ActionMenu para coordenador em DRAFT", async () => {
    fetchEventsMock.mockResolvedValue({
      data: [draftEvent],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    await screen.findByText("Assembleia SP 2026");
    openActionMenu();
    expect(screen.queryByRole("menuitem", { name: /cancelar evento/i })).not.toBeInTheDocument();
  });

  it("oculta cancelar evento para assistente de circuito", async () => {
    authMock.role = "CIRCUIT_ASSISTANT";
    fetchEventsMock.mockResolvedValue({
      data: [{ ...draftEvent, status: EVENT_STATUSES.OPEN }],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    await screen.findByText("Assembleia SP 2026");
    openActionMenu();
    expect(screen.queryByRole("menuitem", { name: /cancelar evento/i })).not.toBeInTheDocument();
  });

  it("oculta ActionMenu para congregação", async () => {
    authMock.role = "CONGREGATION_COORDINATOR";
    fetchEventsMock.mockResolvedValue({
      data: [draftEvent],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    expect(await screen.findByText("Assembleia SP 2026")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /ações/i })).not.toBeInTheDocument();
  });

  it("oculta cancelar evento no ActionMenu para CLOSED", async () => {
    fetchEventsMock.mockResolvedValue({
      data: [{ ...draftEvent, status: EVENT_STATUSES.CLOSED }],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    await screen.findByText("Assembleia SP 2026");
    openActionMenu();
    expect(screen.queryByRole("menuitem", { name: /cancelar evento/i })).not.toBeInTheDocument();
  });

  it("oculta cancelar evento no ActionMenu para CANCELLED", async () => {
    fetchEventsMock.mockResolvedValue({
      data: [{ ...draftEvent, status: EVENT_STATUSES.CANCELLED }],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    expect(await screen.findByText("Assembleia SP 2026")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /ações/i })).not.toBeInTheDocument();
  });

  it("exibe botão 'Inscrever passageiro' para evento OPEN", async () => {
    fetchEventsMock.mockResolvedValue({
      data: [{ ...draftEvent, status: EVENT_STATUSES.OPEN }],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    expect(await screen.findByRole("button", { name: /inscrever passageiro/i })).toBeInTheDocument();
  });

  it("abre modal de inscrição ao clicar em 'Inscrever passageiro'", async () => {
    const openEvent = { ...draftEvent, status: EVENT_STATUSES.OPEN };
    fetchEventsMock.mockResolvedValue({
      data: [openEvent],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });
    fetchEventMock.mockResolvedValue(openEvent);

    render(<EventsPage />, { wrapper: createWrapper() });

    fireEvent.click(await screen.findByRole("button", { name: /inscrever passageiro/i }));

    expect(await screen.findByTestId("enroll-modal")).toBeInTheDocument();
  });

  it("oculta botão 'Inscrever passageiro' para evento DRAFT", async () => {
    fetchEventsMock.mockResolvedValue({
      data: [draftEvent],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    expect(await screen.findByText("Assembleia SP 2026")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /inscrever passageiro/i })).not.toBeInTheDocument();
  });

  it("oculta botão 'Inscrever passageiro' para evento CLOSED", async () => {
    fetchEventsMock.mockResolvedValue({
      data: [{ ...draftEvent, status: EVENT_STATUSES.CLOSED }],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    expect(await screen.findByText("Assembleia SP 2026")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /inscrever passageiro/i })).not.toBeInTheDocument();
  });

  it("oculta botão 'Inscrever passageiro' para evento FINISHED", async () => {
    fetchEventsMock.mockResolvedValue({
      data: [{ ...draftEvent, status: EVENT_STATUSES.FINISHED }],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    expect(await screen.findByText("Assembleia SP 2026")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /inscrever passageiro/i })).not.toBeInTheDocument();
  });

  it("oculta botão 'Inscrever passageiro' para evento CANCELLED", async () => {
    fetchEventsMock.mockResolvedValue({
      data: [{ ...draftEvent, status: EVENT_STATUSES.CANCELLED }],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    expect(await screen.findByText("Assembleia SP 2026")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /inscrever passageiro/i })).not.toBeInTheDocument();
  });

  it("confirma cancelamento de evento via ActionMenu e chama cancelEventAction", async () => {
    const invalidateQueries = vi.spyOn(QueryClient.prototype, "invalidateQueries");
    fetchEventsMock.mockResolvedValue({
      data: [{ ...draftEvent, status: EVENT_STATUSES.OPEN }],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });

    render(<EventsPage />, { wrapper: createWrapper() });

    await screen.findByText("Assembleia SP 2026");
    openActionMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: /cancelar evento/i }));

    expect(screen.getByRole("dialog", { name: "Cancelar Evento" })).toBeInTheDocument();

    const confirmButtons = screen.getAllByRole("button", { name: /cancelar evento/i });
    fireEvent.click(confirmButtons.at(-1)!);

    await waitFor(() => {
      expect(cancelEventActionMock).toHaveBeenCalledWith("event-1");
    });
    await waitFor(() => expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.buses.all }));
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.all });
  });

  it("ao publicar com a sessão expirada, sai da tela", async () => {
    const failure = { success: false as const, error: "Sessão expirada.", code: "SESSION_EXPIRED" };
    fetchEventsMock.mockResolvedValue({
      data: [draftEvent],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });
    publishEventActionMock.mockResolvedValue(failure);
    authMock.redirect.mockReturnValueOnce(true);
    render(<EventsPage />, { wrapper: createWrapper() });

    fireEvent.click(await screen.findByRole("button", { name: /publicar evento/i }));
    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() => expect(authMock.redirect).toHaveBeenCalledWith(failure));
    expect(screen.queryByText("Sessão expirada.")).not.toBeInTheDocument();
  });
});
