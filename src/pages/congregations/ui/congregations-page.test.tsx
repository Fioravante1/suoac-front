import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CongregationsPage } from "./congregations-page";
import { fetchCongregations } from "@/entities/congregation/api/congregation.queries";
import { queryKeys } from "@/shared/api";
import { createCongregationAction } from "../api/create-congregation-action";
import { deleteCongregationAction } from "../api/delete-congregation-action";
import { updateCongregationAction } from "../api/update-congregation-action";

vi.mock("@/shared/auth", () => ({
  useAuthPermissions: () => ({
    user: {
      id: "user-1",
      name: "Coordenador",
      email: "coord@test.com",
      role: "CIRCUIT_COORDINATOR",
      isActive: true,
      circuitId: "circuit-1",
      congregationId: null,
    },
    userRole: "CIRCUIT_COORDINATOR",
    userCircuitId: "circuit-1",
    userCongregationId: null,
    isAuthenticated: true,
    isCircuitUser: true,
    isCircuitCoordinator: true,
    isCircuitAssistant: false,
    isCongregationCoordinator: false,
    isCongregationAssistant: false,
  }),
}));

vi.mock("@/entities/congregation/api/congregation.queries", () => ({
  fetchCongregations: vi.fn(),
}));

vi.mock("../api/create-congregation-action", () => ({
  createCongregationAction: vi.fn(),
}));

vi.mock("../api/update-congregation-action", () => ({
  updateCongregationAction: vi.fn(),
}));

vi.mock("../api/delete-congregation-action", () => ({
  deleteCongregationAction: vi.fn(),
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

const congregation = {
  id: "c-1",
  name: "Taquaral",
  code: "105478",
  email: null,
  city: "Campinas",
  circuitId: "circuit-1",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const fetchCongregationsMock = vi.mocked(fetchCongregations);

describe("CongregationsPage", () => {
  beforeEach(() => {
    fetchCongregationsMock.mockReturnValue(new Promise(() => {})); // returns a pending promise to keep it in loading state
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renderiza o heading Congregações", () => {
    render(<CongregationsPage />, { wrapper: createWrapper() });

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Congregações");
  });

  it("renderiza o botão de nova congregação", () => {
    render(<CongregationsPage />, { wrapper: createWrapper() });

    expect(screen.getByText("+ Nova Congregação")).toBeInTheDocument();
  });

  it("exibe o skeleton enquanto carrega dados", () => {
    render(<CongregationsPage />, { wrapper: createWrapper() });

    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("ao editar a congregação, atualiza também a ocupação e o painel, que mostram o nome dela", async () => {
    fetchCongregationsMock.mockResolvedValue({
      data: [congregation],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });
    vi.mocked(updateCongregationAction).mockResolvedValue({ success: true, data: congregation });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
    render(
      <QueryClientProvider client={queryClient}>
        <CongregationsPage />
      </QueryClientProvider>,
    );

    fireEvent.click((await screen.findAllByRole("button", { name: "Editar Taquaral" }))[0]);
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.buses.all }));
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.all });
  });

  it("ao criar uma congregação, atualiza o painel, que a lista no ranking", async () => {
    fetchCongregationsMock.mockResolvedValue({ data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 1 } });
    vi.mocked(createCongregationAction).mockResolvedValue({ success: true, data: congregation });
    const invalidateQueries = vi.spyOn(QueryClient.prototype, "invalidateQueries");
    render(<CongregationsPage />, { wrapper: createWrapper() });

    fireEvent.click(screen.getByText("+ Nova Congregação"));
    fireEvent.change(screen.getByLabelText("Código"), { target: { value: "105478" } });
    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Taquaral" } });
    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "taquaral@exemplo.com" } });
    fireEvent.change(screen.getByLabelText("Cidade"), { target: { value: "Campinas" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.all }));
    expect(createCongregationAction).toHaveBeenCalled();
  });

  it("ao excluir uma congregação, atualiza o painel", async () => {
    fetchCongregationsMock.mockResolvedValue({
      data: [congregation],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });
    vi.mocked(deleteCongregationAction).mockResolvedValue({ success: true });
    const invalidateQueries = vi.spyOn(QueryClient.prototype, "invalidateQueries");
    render(<CongregationsPage />, { wrapper: createWrapper() });

    fireEvent.click((await screen.findAllByRole("button", { name: "Excluir Taquaral" }))[0]);
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));

    await waitFor(() => expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.dashboard.all }));
    expect(deleteCongregationAction).toHaveBeenCalled();
  });
});
