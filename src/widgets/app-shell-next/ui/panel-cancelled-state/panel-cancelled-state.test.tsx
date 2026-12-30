import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EVENT_STATUSES, EVENT_TYPES, type Event } from "@/entities/event";
import { REFUND_STATUSES } from "@/entities/refund";

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  retry: vi.fn(),
  toast: vi.fn(),
  redirectToSessionExpired: vi.fn(),
}));

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  useQuery: mocks.query,
}));

vi.mock("@/shared/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/auth")>()),
  redirectToSessionExpired: mocks.redirectToSessionExpired,
}));

vi.mock("@/shared/ui/toast", () => ({
  useToast: () => ({ success: mocks.toast, error: mocks.toast }),
}));

vi.mock("@/features/event/manage-refunds", () => ({
  CongregationRefundsModal: ({ congregation }: { congregation: { congregationName: string } | null }) =>
    congregation ? <div role="dialog">{congregation.congregationName}</div> : null,
}));

import { PanelCancelledState } from "./panel-cancelled-state";

const event: Event = {
  id: "e1",
  title: "Assembleia 2027",
  type: EVENT_TYPES.ASSEMBLY,
  status: EVENT_STATUSES.CANCELLED,
  ticketPrice: "40",
  venue: "Salão",
  city: "Campinas",
  state: "SP",
  address: "Rua A",
  registrationDeadline: "2027-10-13T02:59:59.999Z",
  paymentDeadline: "2027-10-20T02:59:59.999Z",
  circuitId: "c1",
  createdById: "u1",
  observations: null,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
  days: [],
};

describe("PanelCancelledState", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.query.mockReturnValue({
      isPending: false,
      isSuccess: true,
      data: {
        totals: {
          affectedPassengers: 2,
          affectedCongregations: 2,
          paidPassengers: 2,
          totalReceived: "160.00",
          totalRefunded: "80.00",
          totalPending: "80.00",
          refundedPercentage: 50,
          totalCongregations: 2,
          settledCongregations: 1,
        },
        congregations: [
          {
            congregationId: "g1",
            congregationName: "Jardim Paulista",
            totalPassengers: 1,
            paidPassengers: 1,
            totalReceived: "80.00",
            totalRefunded: "80.00",
            pendingAmount: "0.00",
            refundedPercentage: 100,
            status: REFUND_STATUSES.REFUNDED,
          },
          {
            congregationId: "g2",
            congregationName: "Cambuí",
            totalPassengers: 1,
            paidPassengers: 1,
            totalReceived: "80.00",
            totalRefunded: "0.00",
            pendingAmount: "80.00",
            refundedPercentage: 0,
            status: REFUND_STATUSES.PENDING,
          },
        ],
      },
    });
  });

  it("mostra KPIs reais, barras de progresso e abre o modal ao clicar na congregação", () => {
    render(
      <PanelCancelledState
        event={{
          ...event,
          cancelledAt: "2026-10-09T01:00:00Z",
          cancelledBy: { id: "u1", name: "Marcos" },
        }}
      />,
    );

    expect(screen.getByText("Evento cancelado em 08/10")).toBeInTheDocument();
    expect(screen.getByText("Cancelado em 08/10 por Marcos")).toBeInTheDocument();
    expect(screen.getByText("1/2")).toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText("Devolvido")).toBeInTheDocument();
    expect(screen.getByText("Pendente")).toBeInTheDocument();
    expect(screen.getAllByRole("progressbar")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Exportar lista" })).toBeEnabled();

    fireEvent.click(screen.getByText("Cambuí"));
    expect(screen.getByRole("dialog")).toHaveTextContent("Cambuí");
  });

  it("leva à entrada quando a sessão acaba na exportação", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 401 }));
    render(<PanelCancelledState event={event} />);

    fireEvent.click(screen.getByRole("button", { name: "Exportar lista" }));

    await waitFor(() => expect(mocks.redirectToSessionExpired).toHaveBeenCalledOnce());
    expect(mocks.toast).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("explica a ausência de congregações", () => {
    mocks.query.mockReturnValue({ isSuccess: true, data: { congregations: [] } });
    render(<PanelCancelledState event={event} />);
    expect(screen.getByText("Nenhuma congregação com pagamentos registrados.")).toBeInTheDocument();
  });

  it("permite recuperar uma falha no carregamento", () => {
    mocks.query.mockReturnValue({ isError: true, refetch: mocks.retry });
    render(<PanelCancelledState event={event} />);
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(mocks.retry).toHaveBeenCalledOnce();
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar");
  });

  it("concorda passageiros e congregações no singular", () => {
    mocks.query.mockReturnValue({
      isSuccess: true,
      data: {
        totals: {
          affectedPassengers: 1,
          affectedCongregations: 1,
          paidPassengers: 1,
          totalReceived: "40.00",
          totalRefunded: "0.00",
          totalPending: "40.00",
          refundedPercentage: 0,
          totalCongregations: 1,
          settledCongregations: 0,
        },
        congregations: [
          {
            congregationId: "g1",
            congregationName: "Central",
            totalPassengers: 1,
            paidPassengers: 1,
            totalReceived: "40.00",
            totalRefunded: "0.00",
            pendingAmount: "40.00",
            refundedPercentage: 0,
            status: REFUND_STATUSES.PENDING,
          },
        ],
      },
    });
    render(<PanelCancelledState event={event} />);
    expect(screen.getByText("em 1 congregação")).toBeInTheDocument();
    expect(screen.getByText("1 passageiro · R$ 40")).toBeInTheDocument();
  });
});
