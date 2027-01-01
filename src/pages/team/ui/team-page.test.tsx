import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  allowed: true,
  replace: vi.fn(),
  query: vi.fn(),
  retry: vi.fn(),
  invalidateQueries: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  redirectOnAuthError: vi.fn(() => false),
  promoteAssistantAction: vi.fn(),
  resendAssistantInvitationAction: vi.fn(),
  revokeAssistantInvitationAction: vi.fn(),
  removeAssistantAction: vi.fn(),
}));

vi.mock("@/shared/auth", () => ({
  USER_ROLE_LABELS: {
    CONGREGATION_COORDINATOR: "Coordenador do arranjo de ônibus na congregação",
    CONGREGATION_ASSISTANT: "Assistente do arranjo de ônibus na congregação",
  },
  redirectOnAuthError: mocks.redirectOnAuthError,
  useAuth: () => ({ user: { id: "u1", congregationId: "g1" } }),
  useAuthPermissions: () => ({ isCongregationCoordinator: mocks.allowed }),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));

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
    }: {
      mutationFn: (vars: unknown) => Promise<unknown>;
      onSuccess?: (data: unknown) => void;
      onError?: (err: unknown) => void;
    }) => ({
      isPending: false,
      mutate: (vars: unknown) => {
        void mutationFn(vars)
          .then((res) => onSuccess?.(res))
          .catch((err) => onError?.(err));
      },
    }),
  };
});

vi.mock("@/shared/ui/toast", () => ({
  useToast: () => ({ success: mocks.toastSuccess, error: mocks.toastError }),
}));

vi.mock("@/features/manage-congregation-team/api/promote-assistant-action", () => ({
  promoteAssistantAction: mocks.promoteAssistantAction,
}));
vi.mock("@/features/manage-congregation-team/api/resend-assistant-invitation-action", () => ({
  resendAssistantInvitationAction: mocks.resendAssistantInvitationAction,
}));
vi.mock("@/features/manage-congregation-team/api/revoke-assistant-invitation-action", () => ({
  revokeAssistantInvitationAction: mocks.revokeAssistantInvitationAction,
}));
vi.mock("@/features/manage-congregation-team/api/remove-assistant-action", () => ({
  removeAssistantAction: mocks.removeAssistantAction,
}));

import { TeamPage } from "./team-page";

const baseTeam = {
  congregation: { id: "g1", name: "Jardim Paulista", code: "31245" },
  coordinator: {
    id: "u1",
    name: "Ana Souza",
    email: "ana@email.com",
    phone: "19999990000",
    createdAt: "2026-09-21T10:00:00Z",
  },
  assistant: null,
  pendingInvitation: null,
};

describe("TeamPage", () => {
  beforeEach(() => {
    mocks.allowed = true;
    vi.clearAllMocks();
    mocks.redirectOnAuthError.mockReturnValue(false);
    mocks.query.mockReturnValue({
      isPending: false,
      isError: false,
      refetch: mocks.retry,
      data: baseTeam,
    });
  });

  it("exibe coordenador, formulário de promoção e matriz de permissões", async () => {
    mocks.promoteAssistantAction.mockResolvedValue({ success: true, data: { id: "inv-1" } });

    render(<TeamPage />);

    expect(screen.getByRole("heading", { name: "Equipe da congregação" })).toBeInTheDocument();
    expect(screen.getByText("Jardim Paulista · Cód. 31245")).toBeInTheDocument();
    expect(screen.getByText("Ana Souza")).toBeInTheDocument();
    expect(screen.getByText("Finalizar e reabrir a lista")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Paulo Lima" } });
    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "paulo@email.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Promover a assistente" }));

    await waitFor(() => {
      expect(mocks.promoteAssistantAction).toHaveBeenCalledWith("g1", {
        name: "Paulo Lima",
        email: "paulo@email.com",
      });
    });
    expect(mocks.invalidateQueries).toHaveBeenCalled();
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Convite de acesso enviado ao assistente.");
  });

  it("exibe erro de servidor quando a promoção falha", async () => {
    mocks.promoteAssistantAction.mockResolvedValue({ success: false, error: "Este e-mail já está cadastrado" });

    render(<TeamPage />);

    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Paulo Lima" } });
    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "paulo@email.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Promover a assistente" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Este e-mail já está cadastrado");
    });
  });

  it("exibe convite pendente, reenvia e exige confirmação para cancelar", async () => {
    mocks.resendAssistantInvitationAction.mockResolvedValue({ success: true, data: { id: "inv-1" } });
    mocks.revokeAssistantInvitationAction.mockResolvedValue({ success: true, data: undefined });
    mocks.query.mockReturnValue({
      isPending: false,
      isError: false,
      refetch: mocks.retry,
      data: {
        ...baseTeam,
        pendingInvitation: {
          id: "inv-1",
          name: "Paulo Lima",
          email: "paulo@email.com",
          phone: "19998123344",
          expiresAt: "2026-12-23T12:00:00Z",
          createdAt: "2026-12-16T12:00:00Z",
        },
      },
    });

    render(<TeamPage />);

    expect(screen.getByText(/Convite pendente/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reenviar convite" }));
    await waitFor(() => {
      expect(mocks.resendAssistantInvitationAction).toHaveBeenCalledWith("g1");
    });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Convite reenviado ao assistente.");

    fireEvent.click(screen.getByRole("button", { name: "Cancelar convite" }));
    expect(mocks.revokeAssistantInvitationAction).not.toHaveBeenCalled();

    const confirmButtons = screen.getAllByRole("button", { name: "Cancelar convite" });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => {
      expect(mocks.revokeAssistantInvitationAction).toHaveBeenCalledWith("g1");
    });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Convite cancelado.");
  });

  it("exibe assistente ativo e exige confirmação antes de remover acesso", async () => {
    mocks.removeAssistantAction.mockResolvedValue({ success: true, data: undefined });
    mocks.query.mockReturnValue({
      isPending: false,
      isError: false,
      refetch: mocks.retry,
      data: {
        ...baseTeam,
        assistant: {
          id: "u2",
          name: "Paulo Lima",
          email: "paulo@email.com",
          phone: "19998123344",
          createdAt: "2026-10-01T10:00:00Z",
        },
      },
    });

    render(<TeamPage />);

    expect(screen.getByText("Paulo Lima")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remover acesso" }));
    expect(mocks.removeAssistantAction).not.toHaveBeenCalled();

    const confirmButtons = screen.getAllByRole("button", { name: "Remover acesso" });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => {
      expect(mocks.removeAssistantAction).toHaveBeenCalledWith("g1");
    });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Acesso do assistente removido.");
  });

  it("exibe erro ao carregar equipe e permite tentar novamente", () => {
    mocks.query.mockReturnValue({
      isPending: false,
      isError: true,
      refetch: mocks.retry,
      data: undefined,
    });

    render(<TeamPage />);

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar os dados da equipe.");
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(mocks.retry).toHaveBeenCalledOnce();
  });

  it("redireciona outros papéis", () => {
    mocks.allowed = false;
    const { container } = render(<TeamPage />);
    expect(container).toBeEmptyDOMElement();
    expect(mocks.replace).toHaveBeenCalledWith("/dashboard");
  });
});
