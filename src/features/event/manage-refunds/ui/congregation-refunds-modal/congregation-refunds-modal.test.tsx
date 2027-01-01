import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { REFUND_STATUSES, type CongregationRefundSummary } from "@/entities/refund";

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  retry: vi.fn(),
  invalidateQueries: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  registerRefundAction: vi.fn(),
  deleteRefundAction: vi.fn(),
  isCircuitUser: true,
}));

vi.mock("@/shared/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/api")>();
  return {
    ...actual,
    useQuery: mocks.query,
    useQueryClient: () => ({ invalidateQueries: mocks.invalidateQueries }),
    useMutation: ({
      mutationFn,
      onSuccess,
      onError,
      onSettled,
    }: {
      mutationFn: (vars: unknown) => Promise<unknown>;
      onSuccess?: (data: unknown, vars: unknown) => void;
      onError?: (err: unknown) => void;
      onSettled?: () => void;
    }) => ({
      isPending: false,
      mutate: (vars: unknown) => {
        void mutationFn(vars)
          .then((res) => onSuccess?.(res, vars))
          .catch((err) => onError?.(err))
          .finally(() => onSettled?.());
      },
    }),
  };
});

vi.mock("@/shared/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/auth")>()),
  useAuthPermissions: () => ({ isCircuitUser: mocks.isCircuitUser }),
}));

vi.mock("@/shared/ui/toast", () => ({
  useToast: () => ({ success: mocks.toastSuccess, error: mocks.toastError }),
}));

vi.mock("../../api/register-refund-action", () => ({ registerRefundAction: mocks.registerRefundAction }));
vi.mock("../../api/delete-refund-action", () => ({ deleteRefundAction: mocks.deleteRefundAction }));

import { CongregationRefundsModal } from "./congregation-refunds-modal";

const congregation: CongregationRefundSummary = {
  congregationId: "g1",
  congregationName: "Jardim Paulista",
  totalPassengers: 3,
  paidPassengers: 3,
  totalReceived: "150.00",
  totalRefunded: "50.00",
  pendingAmount: "100.00",
  refundedPercentage: 33,
  status: REFUND_STATUSES.IN_PROGRESS,
};

describe("CongregationRefundsModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isCircuitUser = true;
    mocks.query.mockReturnValue({
      isPending: false,
      isSuccess: true,
      isError: false,
      refetch: mocks.retry,
      data: [
        {
          id: "r1",
          eventId: "e1",
          congregationId: "g1",
          congregationName: "Jardim Paulista",
          amount: "50.00",
          refundedAt: "2026-10-10T12:00:00.000Z",
          observations: "Lote 1",
          registeredById: "u1",
          createdAt: "2026-10-10T12:00:00.000Z",
        },
      ],
    });
  });

  it("exibe resumo, histórico e registra nova devolução", async () => {
    mocks.registerRefundAction.mockResolvedValue({ success: true, data: { id: "r2" } });

    render(<CongregationRefundsModal eventId="e1" congregation={congregation} onClose={vi.fn()} />);

    expect(screen.getByText("Jardim Paulista")).toBeInTheDocument();
    expect(screen.getByText("Lote 1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Registrar devolução" }));

    await waitFor(() => {
      expect(mocks.registerRefundAction).toHaveBeenCalledWith(
        "e1",
        expect.objectContaining({ congregationId: "g1", amount: 100 }),
      );
    });
    expect(mocks.invalidateQueries).toHaveBeenCalled();
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Devolução registrada.");
  });

  it("exige confirmação antes de estornar uma devolução", async () => {
    mocks.deleteRefundAction.mockResolvedValue({ success: true, data: undefined });

    render(<CongregationRefundsModal eventId="e1" congregation={congregation} onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: /Estornar devolução/ }));
    expect(mocks.deleteRefundAction).not.toHaveBeenCalled();
    expect(screen.getByText("Estornar devolução")).toBeInTheDocument();

    const confirmButtons = screen.getAllByRole("button", { name: "Estornar" });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => {
      expect(mocks.deleteRefundAction).toHaveBeenCalledWith("r1");
    });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Devolução estornada.");
  });

  it("não oferece o estorno a papel de congregação e explica por quê", () => {
    mocks.isCircuitUser = false;

    render(<CongregationRefundsModal eventId="e1" congregation={congregation} onClose={vi.fn()} />);

    expect(screen.getByText("Lote 1")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Estornar devolução/ })).not.toBeInTheDocument();
    expect(screen.getByText("Só o circuito pode estornar uma devolução.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Registrar devolução" })).toBeInTheDocument();
  });

  it("exibe erro ao carregar o histórico e permite tentar novamente", () => {
    mocks.query.mockReturnValue({
      isPending: false,
      isSuccess: false,
      isError: true,
      refetch: mocks.retry,
    });

    render(<CongregationRefundsModal eventId="e1" congregation={congregation} onClose={vi.fn()} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar o histórico");
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(mocks.retry).toHaveBeenCalledOnce();
  });

  it("exibe erro de servidor quando o registro falha", async () => {
    mocks.registerRefundAction.mockResolvedValue({ success: false, error: "Saldo excedido" });

    render(<CongregationRefundsModal eventId="e1" congregation={congregation} onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Registrar devolução" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Saldo excedido");
    });
  });

  it("exibe estado quitado sem formulário quando devolução já está concluída", () => {
    render(
      <CongregationRefundsModal
        eventId="e1"
        congregation={{
          ...congregation,
          totalRefunded: "150.00",
          pendingAmount: "0.00",
          refundedPercentage: 100,
          status: REFUND_STATUSES.REFUNDED,
        }}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText("Devolução desta congregação quitada integralmente.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Registrar devolução" })).not.toBeInTheDocument();
  });
});
