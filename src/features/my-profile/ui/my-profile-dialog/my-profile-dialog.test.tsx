import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Circuit } from "@/entities/circuit";
import type { Congregation } from "@/entities/congregation";
import type { UserProfile } from "@/entities/user";
import { USER_ROLES, type SessionUser, type UserRole } from "@/shared/auth";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useAuthPermissions: vi.fn(),
  useQuery: vi.fn(),
  setQueryData: vi.fn(),
  invalidateQueries: vi.fn(),
  toastSuccess: vi.fn(),
  updateMyProfileAction: vi.fn(),
  refetchProfile: vi.fn(),
  refetchCircuit: vi.fn(),
  refetchCongregation: vi.fn(),
}));

vi.mock("@/shared/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/auth")>()),
  useAuth: mocks.useAuth,
  useAuthPermissions: mocks.useAuthPermissions,
}));

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  useQuery: mocks.useQuery,
  useQueryClient: () => ({
    setQueryData: mocks.setQueryData,
    invalidateQueries: mocks.invalidateQueries,
  }),
}));

vi.mock("@/shared/ui/toast", () => ({
  useToast: () => ({
    success: mocks.toastSuccess,
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    dismiss: vi.fn(),
  }),
}));

vi.mock("../../api/update-my-profile-action", () => ({
  updateMyProfileAction: mocks.updateMyProfileAction,
}));

import { queryKeys } from "@/shared/api";

import { MyProfileModal } from "../my-profile-modal";
import { MyProfileDialog } from "./my-profile-dialog";

const circuitUser: SessionUser = {
  id: "user-1",
  name: "Marcos Oliveira",
  email: "marcos.oliveira@exemplo.com",
  role: USER_ROLES.CIRCUIT_COORDINATOR,
  isActive: true,
  circuitId: "circuit-1",
  congregationId: null,
};

const congregationUser: SessionUser = {
  id: "user-2",
  name: "Ana Souza",
  email: "ana.souza@exemplo.com",
  role: USER_ROLES.CONGREGATION_COORDINATOR,
  isActive: true,
  circuitId: "circuit-1",
  congregationId: "cong-1",
};

const savedProfile: UserProfile = {
  ...circuitUser,
  phone: "19998765432",
};

const circuit: Circuit = {
  id: "circuit-1",
  name: "SP-17",
  city: "Campinas",
  state: "SP",
  congregationCount: 24,
  assistants: [],
};

const congregation: Congregation = {
  id: "cong-1",
  code: "31245",
  name: "Jardim Paulista",
  email: null,
  city: "Campinas",
  isActive: true,
  circuitId: "circuit-1",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

interface QueryStateOverrides {
  profile?: Partial<{ data: UserProfile; isLoading: boolean; isError: boolean; isFetching: boolean }>;
  circuit?: Partial<{ data: Circuit; isLoading: boolean; isError: boolean; isFetching: boolean }>;
  congregation?: Partial<{ data: Congregation; isLoading: boolean; isError: boolean; isFetching: boolean }>;
}

function setupQueries(overrides: QueryStateOverrides = {}) {
  mocks.useQuery.mockImplementation((options: { queryKey: readonly unknown[] }) => {
    const key = options.queryKey;

    if (key[1] === "users") {
      return {
        data: savedProfile,
        isLoading: false,
        isError: false,
        isFetching: false,
        refetch: mocks.refetchProfile,
        ...overrides.profile,
      };
    }

    if (key[1] === "circuits") {
      return {
        data: circuit,
        isLoading: false,
        isError: false,
        isFetching: false,
        refetch: mocks.refetchCircuit,
        ...overrides.circuit,
      };
    }

    return {
      data: congregation,
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: mocks.refetchCongregation,
      ...overrides.congregation,
    };
  });
}

describe("MyProfileDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAuth.mockReturnValue({ user: circuitUser, isAuthenticated: true });
    mocks.useAuthPermissions.mockReturnValue({
      isCircuitUser: true,
      userCongregationId: null,
    });
    setupQueries();
  });

  it("exibe identidade, privilégio por extenso, campos preenchidos e bloco só leitura do circuito", () => {
    render(<MyProfileDialog onClose={vi.fn()} />);

    expect(screen.getByRole("dialog", { name: "Meu perfil" })).toBeInTheDocument();
    expect(screen.getByText("Seus dados no SUOAC")).toBeInTheDocument();
    expect(screen.getByText("Marcos Oliveira")).toBeInTheDocument();
    expect(screen.getByText("Coordenador do arranjo de ônibus no circuito")).toBeInTheDocument();

    expect(screen.getByLabelText("Nome")).toHaveValue("Marcos Oliveira");
    expect(screen.getByLabelText("Celular (opcional)")).toHaveValue("(19) 99876-5432");
    expect(
      screen.getByText("Só você e os responsáveis pelo arranjo no circuito veem este número."),
    ).toBeInTheDocument();

    expect(screen.getByText("marcos.oliveira@exemplo.com")).toBeInTheDocument();
    expect(screen.getByText("É com ele que você entra no SUOAC. Não muda por aqui.")).toBeInTheDocument();
    expect(screen.getByText("Circuito SP-17")).toBeInTheDocument();
    expect(screen.getByText("24 congregações")).toBeInTheDocument();

    expect(screen.getByRole("button", { name: /Salvar alterações/ })).toBeDisabled();
  });

  it.each<[UserRole, string]>([
    [USER_ROLES.CIRCUIT_COORDINATOR, "Coordenador do arranjo de ônibus no circuito"],
    [USER_ROLES.CIRCUIT_ASSISTANT, "Assistente do arranjo de ônibus no circuito"],
    [USER_ROLES.CONGREGATION_COORDINATOR, "Coordenador do arranjo de ônibus na congregação"],
    [USER_ROLES.CONGREGATION_ASSISTANT, "Assistente do arranjo de ônibus na congregação"],
  ])("exibe o privilégio %s sempre por extenso", (role, label) => {
    mocks.useAuth.mockReturnValue({ user: { ...circuitUser, role }, isAuthenticated: true });

    render(<MyProfileDialog onClose={vi.fn()} />);

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("para papéis da congregação, mostra congregação, código e circuito no bloco só leitura", () => {
    mocks.useAuth.mockReturnValue({ user: congregationUser, isAuthenticated: true });
    mocks.useAuthPermissions.mockReturnValue({ isCircuitUser: false, userCongregationId: "cong-1" });
    setupQueries({ profile: { data: { ...congregationUser, phone: "19981234567" } } });

    render(<MyProfileDialog onClose={vi.fn()} />);

    expect(screen.getByText("Congregação")).toBeInTheDocument();
    expect(screen.getByText("Jardim Paulista · Cód. 31245")).toBeInTheDocument();
    expect(screen.getByText("Circuito SP-17")).toBeInTheDocument();
  });

  it("mostra skeletons e mantém salvar desabilitado enquanto carrega GET /users/me", () => {
    setupQueries({ profile: { data: undefined, isLoading: true } });

    render(<MyProfileDialog onClose={vi.fn()} />);

    expect(screen.getByRole("status", { name: "Carregando seus dados" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Nome")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Salvar alterações/ })).toBeDisabled();
  });

  it("permite tentar de novo quando o carregamento do perfil falha", () => {
    setupQueries({ profile: { data: undefined, isError: true } });

    render(<MyProfileDialog onClose={vi.fn()} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar seus dados.");
    expect(screen.getByRole("button", { name: /Salvar alterações/ })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(mocks.refetchProfile).toHaveBeenCalledOnce();
  });

  it("valida nome e celular durante a digitação e leva o foco ao primeiro campo inválido ao salvar", async () => {
    render(<MyProfileDialog onClose={vi.fn()} />);

    const nameInput = screen.getByLabelText("Nome");
    const phoneInput = screen.getByLabelText("Celular (opcional)");

    fireEvent.change(nameInput, { target: { value: "" } });
    fireEvent.change(phoneInput, { target: { value: "199987" } });

    expect(await screen.findByText("Informe seu nome.")).toBeInTheDocument();
    expect(await screen.findByText("Informe o DDD e o número completo, com 8 ou 9 dígitos.")).toBeInTheDocument();

    const saveButton = screen.getByRole("button", { name: /Salvar alterações/ });
    expect(saveButton).toBeEnabled();

    fireEvent.click(saveButton);

    await waitFor(() => expect(nameInput).toHaveFocus());
    expect(mocks.updateMyProfileAction).not.toHaveBeenCalled();
  });

  it("leva o foco ao celular quando apenas ele está inválido", async () => {
    render(<MyProfileDialog onClose={vi.fn()} />);

    const phoneInput = screen.getByLabelText("Celular (opcional)");
    fireEvent.change(phoneInput, { target: { value: "199987" } });

    expect(await screen.findByText("Informe o DDD e o número completo, com 8 ou 9 dígitos.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Salvar alterações/ }));

    await waitFor(() => expect(phoneInput).toHaveFocus());
    expect(mocks.updateMyProfileAction).not.toHaveBeenCalled();
  });

  it("salva alterações, atualiza o cache, dispara toast e fecha o modal", async () => {
    const onClose = vi.fn();
    const updated: UserProfile = {
      ...savedProfile,
      name: "Marcos A. Oliveira",
      phone: null,
    };
    mocks.updateMyProfileAction.mockResolvedValueOnce({ ok: true, profile: updated });

    render(<MyProfileDialog onClose={onClose} />);

    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Marcos A. Oliveira" } });
    fireEvent.change(screen.getByLabelText("Celular (opcional)"), { target: { value: "" } });

    fireEvent.click(screen.getByRole("button", { name: /Salvar alterações/ }));

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());

    expect(mocks.updateMyProfileAction).toHaveBeenCalledWith({
      name: "Marcos A. Oliveira",
      phone: "",
    });
    expect(mocks.setQueryData).toHaveBeenCalledWith(queryKeys.users.me("user-1"), updated);
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.circuits.own("circuit-1") });
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.congregationTeam.all });
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Perfil atualizado.");
  });

  it("envia apenas o campo alterado quando somente o celular muda", async () => {
    const onClose = vi.fn();
    const updated: UserProfile = { ...savedProfile, phone: "19997120045" };
    mocks.updateMyProfileAction.mockResolvedValueOnce({ ok: true, profile: updated });

    render(<MyProfileDialog onClose={onClose} />);

    fireEvent.change(screen.getByLabelText("Celular (opcional)"), { target: { value: "19997120045" } });
    fireEvent.click(screen.getByRole("button", { name: /Salvar alterações/ }));

    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(mocks.updateMyProfileAction).toHaveBeenCalledWith({ phone: "(19) 99712-0045" });
  });

  it("devolve erros de validação da API para o campo correspondente", async () => {
    const onClose = vi.fn();
    mocks.updateMyProfileAction.mockResolvedValueOnce({
      ok: false,
      error: "O celular deve ter DDD e 8 ou 9 dígitos",
      fields: [{ field: "phone", message: "O celular deve ter DDD e 8 ou 9 dígitos" }],
    });

    render(<MyProfileDialog onClose={onClose} />);

    const phoneInput = screen.getByLabelText("Celular (opcional)");
    fireEvent.change(phoneInput, { target: { value: "19997120045" } });
    fireEvent.click(screen.getByRole("button", { name: /Salvar alterações/ }));

    expect(await screen.findByText("O celular deve ter DDD e 8 ou 9 dígitos")).toBeInTheDocument();
    expect(phoneInput).toHaveFocus();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("mantém o modal aberto com o texto digitado e exibe a faixa de erro quando salvar falha", async () => {
    const onClose = vi.fn();
    mocks.updateMyProfileAction.mockResolvedValueOnce({
      ok: false,
      error: "Não foi possível salvar. Verifique sua conexão e tente novamente. O que você digitou continua aqui.",
    });

    render(<MyProfileDialog onClose={onClose} />);

    const phoneInput = screen.getByLabelText("Celular (opcional)");
    fireEvent.change(phoneInput, { target: { value: "19997120045" } });
    fireEvent.click(screen.getByRole("button", { name: /Salvar alterações/ }));

    expect(
      await screen.findByText(
        "Não foi possível salvar. Verifique sua conexão e tente novamente. O que você digitou continua aqui.",
      ),
    ).toBeInTheDocument();
    expect(phoneInput).toHaveValue("(19) 99712-0045");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("desabilita campos e botões e mostra Salvando… enquanto envia", async () => {
    let resolveSave: ((value: { ok: true; profile: UserProfile }) => void) | undefined;
    mocks.updateMyProfileAction.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve;
        }),
    );

    const onClose = vi.fn();
    render(<MyProfileDialog onClose={onClose} />);

    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Marcos Silva" } });
    fireEvent.click(screen.getByRole("button", { name: /Salvar alterações/ }));

    await waitFor(() => expect(screen.getByRole("button", { name: /Salvando…/ })).toBeDisabled());
    expect(screen.getByLabelText("Nome")).toBeDisabled();
    expect(screen.getByLabelText("Celular (opcional)")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();

    // Fechar pelo botão X é bloqueado durante o envio
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onClose).not.toHaveBeenCalled();

    resolveSave?.({ ok: true, profile: { ...savedProfile, name: "Marcos Silva" } });
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  });

  it("exibe erro no bloco de escopo com opção de tentar de novo, sem misturar skeleton e erro", () => {
    mocks.useAuth.mockReturnValue({ user: congregationUser, isAuthenticated: true });
    mocks.useAuthPermissions.mockReturnValue({ isCircuitUser: false, userCongregationId: "cong-1" });
    setupQueries({
      profile: { data: { ...congregationUser, phone: "19981234567" } },
      circuit: { data: undefined, isLoading: true },
      congregation: { data: undefined, isError: true },
    });

    const { rerender } = render(<MyProfileDialog onClose={vi.fn()} />);

    expect(screen.getByRole("status", { name: "Carregando a congregação" })).toBeInTheDocument();
    expect(screen.queryByText("Não foi possível carregar a congregação.")).not.toBeInTheDocument();

    setupQueries({
      profile: { data: { ...congregationUser, phone: "19981234567" } },
      circuit: { data: circuit, isLoading: false },
      congregation: { data: undefined, isError: true },
    });

    rerender(<MyProfileDialog onClose={vi.fn()} />);

    expect(screen.getByText("Não foi possível carregar a congregação.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(mocks.refetchCircuit).toHaveBeenCalledOnce();
    expect(mocks.refetchCongregation).toHaveBeenCalledOnce();
  });

  it("sincroniza o formulário quando GET /users/me atualiza em background sem edição local", async () => {
    const { rerender } = render(<MyProfileDialog onClose={vi.fn()} />);

    expect(screen.getByLabelText("Nome")).toHaveValue("Marcos Oliveira");
    expect(screen.getByRole("button", { name: /Salvar alterações/ })).toBeDisabled();

    setupQueries({ profile: { data: { ...savedProfile, name: "Marcos Atualizado" } } });
    rerender(<MyProfileDialog onClose={vi.fn()} />);

    await waitFor(() => expect(screen.getByLabelText("Nome")).toHaveValue("Marcos Atualizado"));
    expect(screen.getByRole("button", { name: /Salvar alterações/ })).toBeDisabled();
  });

  it("descarta alterações não salvas ao fechar e reabrir o modal", () => {
    const { rerender } = render(<MyProfileModal open onClose={vi.fn()} />);

    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Rascunho Descartado" } });
    expect(screen.getByLabelText("Nome")).toHaveValue("Rascunho Descartado");

    rerender(<MyProfileModal open={false} onClose={vi.fn()} />);
    rerender(<MyProfileModal open onClose={vi.fn()} />);

    expect(screen.getByLabelText("Nome")).toHaveValue("Marcos Oliveira");
    expect(screen.getByRole("button", { name: /Salvar alterações/ })).toBeDisabled();
  });
});
