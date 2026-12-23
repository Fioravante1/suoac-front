import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { USER_ROLES, type SessionUser } from "@/shared/auth";

import { MoreScreen } from "./more-screen";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useAuthPermissions: vi.fn(),
  useQuery: vi.fn(),
  useSelectedEvent: vi.fn(),
  useIsDarkTheme: vi.fn(),
  toggleTheme: vi.fn(),
  signOut: vi.fn(),
  isSigningOut: false,
}));

vi.mock("@/shared/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/auth")>()),
  useAuth: mocks.useAuth,
  useAuthPermissions: mocks.useAuthPermissions,
}));
vi.mock("@/shared/api", async (original) => ({
  ...(await original<typeof import("@/shared/api")>()),
  useQuery: mocks.useQuery,
}));
vi.mock("@/entities/congregation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/congregation")>()),
  congregationEventStatusesOptions: (eventId: string) => ({ queryKey: ["event-statuses", eventId] }),
}));
vi.mock("@/entities/bus", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/bus")>()),
  eventOccupancyOptions: (eventId: string) => ({ queryKey: ["occupancy", eventId] }),
}));
vi.mock("@/features/select-event", () => ({ useSelectedEvent: mocks.useSelectedEvent }));
vi.mock("@/shared/theme", () => ({
  useTheme: () => ({ toggle: mocks.toggleTheme }),
  useIsDarkTheme: mocks.useIsDarkTheme,
}));
vi.mock("../../model", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../model")>()),
  useSignOut: () => ({ signOut: mocks.signOut, isSigningOut: mocks.isSigningOut }),
}));
vi.mock("@/features/change-password", () => ({
  ChangePasswordModal: ({ open, onClose }: { open: boolean; onClose: () => void }) =>
    open ? (
      <div role="dialog" aria-label="Alterar senha">
        <button type="button" onClick={onClose}>
          Fechar modal
        </button>
      </div>
    ) : null,
}));
vi.mock("@/features/my-profile", () => ({
  MyProfileModal: ({ open, onClose }: { open: boolean; onClose: () => void }) =>
    open ? (
      <div role="dialog" aria-label="Meu perfil">
        <button type="button" onClick={onClose}>
          Fechar perfil
        </button>
      </div>
    ) : null,
}));
vi.mock("../account-circuit", () => ({ AccountCircuit: () => <span>Circuito SP-17</span> }));

const coordinator: SessionUser = {
  id: "user-1",
  name: "Marcos Oliveira",
  email: "marcos.oliveira@gmail.com",
  role: USER_ROLES.CIRCUIT_COORDINATOR,
  isActive: true,
  circuitId: "circuit-1",
  congregationId: null,
};

/** Responde só à consulta com essa chave; as outras seguem carregando. */
function answerQuery(key: string, data: unknown) {
  mocks.useQuery.mockImplementation(({ queryKey }: { queryKey: string[] }) => ({
    data: queryKey[0] === key ? data : undefined,
  }));
}

describe("MoreScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isSigningOut = false;
    mocks.useAuth.mockReturnValue({ user: coordinator, isAuthenticated: true });
    mocks.useAuthPermissions.mockReturnValue({ isCircuitUser: true, userRole: USER_ROLES.CIRCUIT_COORDINATOR });
    mocks.useSelectedEvent.mockReturnValue({ event: { id: "event-1" } });
    mocks.useQuery.mockReturnValue({ data: undefined });
    mocks.useIsDarkTheme.mockReturnValue(false);
  });

  it("mostra a conta: nome, e-mail, privilégio por extenso e circuito, sem link para o perfil", () => {
    render(<MoreScreen />);

    const account = screen.getByRole("region", { name: "Dados da conta" });

    expect(within(account).getByText("Marcos Oliveira")).toBeInTheDocument();
    expect(within(account).getByText("marcos.oliveira@gmail.com")).toBeInTheDocument();
    expect(within(account).getByText("Coordenador do arranjo de ônibus no circuito")).toBeInTheDocument();
    expect(within(account).getByText("Circuito SP-17")).toBeInTheDocument();
    expect(within(account).queryByRole("link")).not.toBeInTheDocument();
  });

  it("leva os atalhos do evento às telas empilhadas", () => {
    render(<MoreScreen />);

    const group = screen.getByRole("region", { name: "Evento" });

    expect(within(group).getByRole("link", { name: /Ônibus/ })).toHaveAttribute("href", "/buses");
    expect(within(group).getByRole("link", { name: /Congregações/ })).toHaveAttribute("href", "/congregations");
    expect(within(group).getByRole("link", { name: /Listas e exportações/ })).toHaveAttribute("href", "/lists");
    expect(within(group).getByRole("link", { name: /Listas e exportações/ })).toHaveTextContent(
      "Embarque, pagamentos, WhatsApp",
    );
  });

  it("para os papéis da congregação, deixa de fora os atalhos do evento e mantém a conta", () => {
    mocks.useAuthPermissions.mockReturnValue({ isCircuitUser: false });

    render(<MoreScreen />);

    expect(screen.queryByRole("region", { name: "Evento" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Ônibus/ })).not.toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Tema escuro" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
  });

  it("resume as congregações do evento: quantas no circuito e quantas finalizaram", () => {
    answerQuery("event-statuses", [
      { status: "FINALIZED" },
      { status: "PENDING" },
      { status: "PENDING" },
      { status: "FINALIZED" },
    ]);

    render(<MoreScreen />);

    expect(screen.getByRole("link", { name: /Congregações/ })).toHaveTextContent("4 no circuito · 2 finalizadas");
  });

  it("escreve a finalizada no singular quando só uma terminou", () => {
    answerQuery("event-statuses", [{ status: "FINALIZED" }, { status: "PENDING" }]);

    render(<MoreScreen />);

    expect(screen.getByRole("link", { name: /Congregações/ })).toHaveTextContent("2 no circuito · 1 finalizada");
  });

  it("deixa o apoio das congregações em branco enquanto a situação não chega", () => {
    render(<MoreScreen />);

    expect(screen.getByRole("link", { name: /Congregações/ })).not.toHaveTextContent("no circuito");
  });

  it("diz quantos ônibus e lugares o evento tem", () => {
    answerQuery("occupancy", { days: [{ status: "ACTIVE", capacity: 874, buses: Array.from({ length: 19 }) }] });

    render(<MoreScreen />);

    expect(screen.getByRole("link", { name: /Ônibus/ })).toHaveTextContent("19 ônibus · 874 lugares");
  });

  it("deixa o apoio de Ônibus em branco enquanto a ocupação não chega", () => {
    render(<MoreScreen />);

    expect(screen.getByRole("link", { name: /Ônibus/ })).not.toHaveTextContent("lugares");
  });

  it("alterna o tema pelo interruptor, que mostra o tema que está na tela", () => {
    mocks.useIsDarkTheme.mockReturnValue(true);

    render(<MoreScreen />);
    const toggle = screen.getByRole("switch", { name: "Tema escuro" });

    expect(toggle).toBeChecked();

    fireEvent.click(toggle);

    expect(mocks.toggleTheme).toHaveBeenCalledOnce();
  });

  it("mostra Meu perfil como primeira linha do grupo Conta e abre o modal ao tocar", () => {
    render(<MoreScreen />);

    const group = screen.getByRole("region", { name: "Conta" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons[0]).toHaveTextContent("Meu perfil");
    expect(buttons[0]).toHaveTextContent("Nome e celular");

    expect(screen.queryByRole("dialog", { name: "Meu perfil" })).not.toBeInTheDocument();

    fireEvent.click(buttons[0]);
    expect(screen.getByRole("dialog", { name: "Meu perfil" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Fechar perfil" }));
    expect(screen.queryByRole("dialog", { name: "Meu perfil" })).not.toBeInTheDocument();
  });

  it("deixa Alterar senha habilitado, sem aviso de em breve", () => {
    render(<MoreScreen />);
    const button = screen.getByRole("button", { name: /Alterar senha/ });

    expect(button).not.toHaveAttribute("aria-disabled");
    expect(button).not.toHaveTextContent("Em breve");
  });

  it("abre o modal de troca de senha ao tocar em Alterar senha e o fecha de volta", () => {
    render(<MoreScreen />);
    expect(screen.queryByRole("dialog", { name: "Alterar senha" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Alterar senha/ }));
    expect(screen.getByRole("dialog", { name: "Alterar senha" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Fechar modal" }));
    expect(screen.queryByRole("dialog", { name: "Alterar senha" })).not.toBeInTheDocument();
  });

  it("sai da conta pelo Sair", () => {
    render(<MoreScreen />);

    fireEvent.click(screen.getByRole("button", { name: "Sair" }));

    expect(mocks.signOut).toHaveBeenCalledOnce();
  });

  it("tem o título Mais para leitor de tela", () => {
    render(<MoreScreen />);

    expect(screen.getByRole("heading", { level: 1, name: "Mais" })).toBeInTheDocument();
  });

  it("fica de fora sem usuário na sessão", () => {
    mocks.useAuth.mockReturnValue({ user: null, isAuthenticated: false });

    const { container } = render(<MoreScreen />);

    expect(container).toBeEmptyDOMElement();
  });

  it("desabilita consultas de circuito para a congregação", () => {
    mocks.useAuthPermissions.mockReturnValue({ isCircuitUser: false });
    render(<MoreScreen />);
    expect(mocks.useQuery).toHaveBeenCalledWith(expect.objectContaining({ enabled: false }));
    expect(mocks.useQuery).not.toHaveBeenCalledWith(expect.objectContaining({ enabled: true }));
  });
});
