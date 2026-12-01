import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { USER_ROLES, type SessionUser } from "@/shared/auth";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useQuery: vi.fn(),
  change: vi.fn(),
  requestReset: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn(), dismiss: vi.fn() },
}));

vi.mock("@/shared/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/auth")>()),
  useAuth: mocks.useAuth,
}));
vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  useQuery: mocks.useQuery,
}));
vi.mock("@/shared/ui/toast", () => ({ useToast: () => mocks.toast }));
vi.mock("../../api/password-change-context", () => ({
  passwordChangeContextOptions: (userId: string) => ({ queryKey: ["password-change-context", userId] }),
}));
vi.mock("../../api/voluntary-change-password-action", () => ({ voluntaryChangePasswordAction: mocks.change }));
vi.mock("../../api/request-account-password-reset-action", () => ({
  requestAccountPasswordResetAction: mocks.requestReset,
}));

import type { PasswordChangeContext } from "../../api/password-change-context";
import { ChangePasswordModal } from "./change-password-modal";

const user: SessionUser = {
  id: "user-1",
  name: "Marcos Oliveira",
  email: "marcos.oliveira@gmail.com",
  role: USER_ROLES.CIRCUIT_COORDINATOR,
  isActive: true,
  circuitId: "circuit-1",
  congregationId: null,
};

const CURRENT = "80275@Suoac";
const NEW_PASSWORD = "NovaSenha@Forte123";
const DAY = 24 * 60 * 60 * 1000;

const context: PasswordChangeContext = {
  passwordChangedAt: "2026-08-15T14:30:00.000Z",
  otherActiveSessionsCount: 3,
  lastOtherSessionAt: new Date(Date.now() - 3 * DAY).toISOString(),
  lockedUntil: null,
  remainingAttempts: 5,
};

function mockContext(data: PasswordChangeContext | undefined, isLoading = false) {
  mocks.useQuery.mockReturnValue({ data, isLoading });
}

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function fillValidForm() {
  fill("Senha atual", CURRENT);
  fill("Nova senha", NEW_PASSWORD);
  fill("Confirme a nova senha", NEW_PASSWORD);
}

function submit() {
  fireEvent.click(screen.getByRole("button", { name: "Alterar senha" }));
}

function renderModal(props: Partial<React.ComponentProps<typeof ChangePasswordModal>> = {}) {
  const onClose = vi.fn();
  const view = render(<ChangePasswordModal open onClose={onClose} {...props} />);

  return { onClose, ...view };
}

describe("ChangePasswordModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAuth.mockReturnValue({ user, isAuthenticated: true });
    mockContext(context);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("fechado", () => {
    it("não renderiza nada", () => {
      render(<ChangePasswordModal open={false} onClose={vi.fn()} />);

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  describe("passo do formulário", () => {
    it("abre nomeado pelo título, com a conta e a última alteração no subtítulo", () => {
      renderModal();

      expect(screen.getByRole("dialog", { name: "Alterar senha" })).toBeInTheDocument();
      expect(screen.getByText("marcos.oliveira@gmail.com · Última alteração em 15/08/2026")).toBeInTheDocument();
    });

    it("omite a última alteração em conta antiga, sem registro", () => {
      mockContext({ ...context, passwordChangedAt: null });
      renderModal();

      expect(screen.getByText("marcos.oliveira@gmail.com")).toBeInTheDocument();
    });

    it("leva o e-mail da conta num campo de usuário fora da tela, para o gerenciador de senhas", () => {
      renderModal();
      const username = screen.getByDisplayValue("marcos.oliveira@gmail.com");

      expect(username).toHaveAttribute("name", "username");
      expect(username).toHaveAttribute("autocomplete", "username");
      expect(username).toHaveAttribute("readonly");
      expect(username).toHaveAttribute("tabindex", "-1");
    });

    it("foca a senha atual ao abrir", () => {
      renderModal();

      expect(screen.getByLabelText("Senha atual")).toHaveFocus();
    });

    it("mostra a contagem e o último acesso dos outros dispositivos, marcado por padrão", () => {
      renderModal();
      const card = screen.getByRole("checkbox", { name: /Desconectar os outros dispositivos/ });

      expect(card).toHaveAttribute("aria-checked", "true");
      expect(card).toHaveTextContent("3 dispositivos conectados · último acesso há 3 dias");
    });

    it("sem outros dispositivos, o card fica desmarcado, desabilitado e sem efeito ao clicar", () => {
      mockContext({ ...context, otherActiveSessionsCount: 0, lastOtherSessionAt: null });
      renderModal();
      const card = screen.getByRole("checkbox");

      expect(card).toHaveTextContent("Você não está conectado em nenhum outro dispositivo.");
      expect(card).toHaveAttribute("aria-checked", "false");
      expect(card).toHaveAttribute("aria-disabled", "true");

      fireEvent.click(card);
      expect(card).toHaveAttribute("aria-checked", "false");
    });

    it("sem outros dispositivos, envia revokeOtherSessions falso", async () => {
      mockContext({ ...context, otherActiveSessionsCount: 0, lastOtherSessionAt: null });
      mocks.change.mockResolvedValue({ ok: true, revokedSessionsCount: 0, changedAt: new Date().toISOString() });
      renderModal();
      fillValidForm();

      submit();

      expect(await screen.findByText("Nenhum outro estava conectado")).toBeInTheDocument();
      expect(mocks.change).toHaveBeenCalledWith(expect.objectContaining({ revokeOtherSessions: false }));
    });

    it("cai no texto sem contagem quando o contexto não carrega", () => {
      mockContext(undefined);
      renderModal();

      expect(screen.getByRole("checkbox")).toHaveTextContent("Encerra a sessão em todos os outros dispositivos");
    });

    it("avisa que verifica os dispositivos enquanto o contexto carrega", () => {
      mockContext(undefined, true);
      renderModal();

      expect(screen.getByRole("checkbox")).toHaveTextContent("Verificando onde você está conectado");
    });

    it("confere os 5 requisitos da senha enquanto se digita", () => {
      renderModal();

      fill("Nova senha", "abc");
      expect(screen.getByText("1 de 5 requisitos cumpridos.")).toBeInTheDocument();

      fill("Nova senha", NEW_PASSWORD);
      expect(screen.getByText("5 de 5 requisitos cumpridos.")).toBeInTheDocument();
    });

    it("diz na hora se a confirmação coincide ou não", () => {
      renderModal();
      fill("Nova senha", NEW_PASSWORD);

      fill("Confirme a nova senha", "NovaSenha@Forte12");
      expect(screen.getByText("As senhas não coincidem")).toBeInTheDocument();

      fill("Confirme a nova senha", NEW_PASSWORD);
      expect(screen.getByText("As senhas coincidem")).toBeInTheDocument();
    });

    it("clicar com o formulário incompleto aponta o primeiro erro e não chama a API", async () => {
      renderModal();
      fill("Nova senha", "curta");

      submit();

      expect(await screen.findByText("Informe sua senha atual.")).toBeInTheDocument();
      expect(screen.getByLabelText("Senha atual")).toHaveFocus();
      expect(mocks.change).not.toHaveBeenCalled();
    });

    it("recusa a nova senha igual à atual, sem chamar a API", async () => {
      renderModal();
      fill("Senha atual", NEW_PASSWORD);
      fill("Nova senha", NEW_PASSWORD);
      fill("Confirme a nova senha", NEW_PASSWORD);

      submit();

      expect(await screen.findByText("A nova senha deve ser diferente da atual.")).toBeInTheDocument();
      expect(mocks.change).not.toHaveBeenCalled();
    });

    it("alterna a escolha de desconectar os outros dispositivos", () => {
      renderModal();
      const card = screen.getByRole("checkbox");

      fireEvent.click(card);
      expect(card).toHaveAttribute("aria-checked", "false");

      fireEvent.click(card);
      expect(card).toHaveAttribute("aria-checked", "true");
    });
  });

  describe("troca de senha", () => {
    it("envia a troca pedindo para desconectar os outros dispositivos e mostra a conclusão", async () => {
      mocks.change.mockResolvedValue({ ok: true, revokedSessionsCount: 3, changedAt: new Date().toISOString() });
      renderModal();
      fillValidForm();

      submit();

      expect(await screen.findByText("Sua senha foi alterada")).toBeInTheDocument();
      expect(mocks.change).toHaveBeenCalledWith({
        currentPassword: CURRENT,
        newPassword: NEW_PASSWORD,
        confirmPassword: NEW_PASSWORD,
        revokeOtherSessions: true,
      });
      expect(screen.getByRole("dialog", { name: "Senha alterada" })).toBeInTheDocument();
      expect(screen.getByText("3 desconectados")).toBeInTheDocument();
      expect(screen.getByText(/^Hoje, \d{2}:\d{2}$/)).toBeInTheDocument();
      expect(mocks.toast.success).toHaveBeenCalledWith("Senha alterada");
    });

    it("com a escolha desmarcada, mantém os outros dispositivos conectados", async () => {
      mocks.change.mockResolvedValue({ ok: true, revokedSessionsCount: 0, changedAt: new Date().toISOString() });
      renderModal();
      fillValidForm();
      fireEvent.click(screen.getByRole("checkbox"));

      submit();

      expect(await screen.findByText("Mantidos conectados")).toBeInTheDocument();
      expect(mocks.change).toHaveBeenCalledWith(expect.objectContaining({ revokeOtherSessions: false }));
    });

    it("conclui pelo botão Concluir", async () => {
      mocks.change.mockResolvedValue({ ok: true, revokedSessionsCount: 0, changedAt: new Date().toISOString() });
      const { onClose } = renderModal();
      fillValidForm();
      submit();

      fireEvent.click(await screen.findByRole("button", { name: "Concluir" }));

      expect(onClose).toHaveBeenCalledOnce();
    });

    it("mostra Salvando… e desabilita o envio enquanto a API responde", async () => {
      let resolveChange: (value: unknown) => void = () => undefined;
      mocks.change.mockReturnValue(new Promise((resolve) => (resolveChange = resolve)));
      renderModal();
      fillValidForm();

      submit();

      const saving = await screen.findByRole("button", { name: /Salvando/ });
      expect(saving).toBeDisabled();

      resolveChange({ ok: true, revokedSessionsCount: 0, changedAt: new Date().toISOString() });
      expect(await screen.findByText("Sua senha foi alterada")).toBeInTheDocument();
    });

    it("401 limpa a senha atual, devolve o foco a ela e conta as tentativas que restam", async () => {
      mocks.change.mockResolvedValue({
        ok: false,
        field: "currentPassword",
        error: "Senha atual incorreta.",
        remainingAttempts: 4,
      });
      renderModal();
      fillValidForm();

      submit();

      expect(await screen.findByText("Senha atual incorreta · 4 tentativas restantes")).toBeInTheDocument();
      const field = screen.getByLabelText("Senha atual");
      expect(field).toHaveValue("");
      await waitFor(() => expect(field).toHaveFocus());
      expect(screen.getByLabelText("Nova senha")).toHaveValue(NEW_PASSWORD);
    });

    it("422 aponta a nova senha", async () => {
      mocks.change.mockResolvedValue({
        ok: false,
        field: "newPassword",
        error: "A nova senha deve ser diferente da atual.",
      });
      renderModal();
      fillValidForm();

      submit();

      expect(await screen.findByText("A nova senha deve ser diferente da atual.")).toBeInTheDocument();
    });

    it("falha sem campo vira aviso no topo do formulário", async () => {
      mocks.change.mockResolvedValue({ ok: false, error: "Não foi possível alterar a senha. Tente novamente." });
      renderModal();
      fillValidForm();

      submit();

      expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível alterar a senha. Tente novamente.");
      expect(screen.getByRole("dialog", { name: "Alterar senha" })).toBeInTheDocument();
    });

    it("429 mostra a faixa de bloqueio, desabilita os campos e o envio, e oferece redefinir pelo e-mail", async () => {
      mocks.change.mockResolvedValue({
        ok: false,
        error: "Muitas tentativas incorretas. Aguarde antes de tentar novamente.",
        lockedUntil: "2026-11-30T19:50:00.000Z",
        retryAfterSeconds: 900,
      });
      renderModal();
      fillValidForm();

      submit();

      const banner = await screen.findByText(/Muitas tentativas incorretas\. Tente de novo às \d{2}:\d{2}/);
      expect(banner).toBeInTheDocument();
      expect(screen.getByLabelText("Senha atual")).toBeDisabled();
      expect(screen.getByLabelText("Nova senha")).toBeDisabled();
      expect(screen.getByLabelText("Confirme a nova senha")).toBeDisabled();
      expect(screen.getByRole("button", { name: "Alterar senha" })).toBeDisabled();

      fireEvent.click(screen.getByRole("button", { name: "Redefinir pelo e-mail" }));
      expect(screen.getByRole("dialog", { name: "Redefinir pelo e-mail" })).toBeInTheDocument();
    });

    it("abre já bloqueado quando o contexto diz que o bloqueio está valendo", () => {
      mockContext({ ...context, lockedUntil: "2026-11-30T19:50:00.000Z", remainingAttempts: 0 });
      renderModal();

      expect(screen.getByLabelText("Senha atual")).toBeDisabled();
      expect(screen.getByRole("button", { name: "Alterar senha" })).toBeDisabled();
    });
  });

  describe("etapas e acessibilidade", () => {
    it("move o foco para a nova etapa a cada troca, nomeada pelo título", async () => {
      mocks.requestReset.mockResolvedValue({ status: "success" });
      renderModal();

      fireEvent.click(screen.getByRole("button", { name: "Esqueceu a senha atual?" }));
      expect(screen.getByRole("group", { name: "Redefinir pelo e-mail" })).toHaveFocus();

      fireEvent.click(screen.getByRole("button", { name: "Enviar link" }));
      await screen.findByRole("group", { name: "Confira seu e-mail" });
      expect(screen.getByRole("group", { name: "Confira seu e-mail" })).toHaveFocus();
    });

    it("volta o foco ao formulário ao voltar", () => {
      renderModal();
      fireEvent.click(screen.getByRole("button", { name: "Esqueceu a senha atual?" }));

      fireEvent.click(screen.getByRole("button", { name: /Voltar/ }));

      expect(screen.getByRole("group", { name: "Alterar senha" })).toHaveFocus();
    });

    it("na conclusão, o subtítulo não repete a data antiga da última alteração", async () => {
      mocks.change.mockResolvedValue({ ok: true, revokedSessionsCount: 0, changedAt: new Date().toISOString() });
      renderModal();
      expect(screen.getByText(/Última alteração em 15\/08\/2026/)).toBeInTheDocument();
      fillValidForm();

      submit();

      await screen.findByText("Sua senha foi alterada");
      expect(screen.queryByText(/Última alteração/)).not.toBeInTheDocument();
      expect(screen.getAllByText("marcos.oliveira@gmail.com").length).toBeGreaterThan(1);
    });

    it("mostra a data da última alteração no fuso do Brasil", () => {
      mockContext({ ...context, passwordChangedAt: "2026-08-16T01:30:00.000Z" });
      renderModal();

      expect(screen.getByText(/Última alteração em 15\/08\/2026/)).toBeInTheDocument();
    });

    it("libera os campos e o botão quando o bloqueio vence com o modal aberto", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-11-30T19:00:00.000Z"));
      mockContext({ ...context, lockedUntil: "2026-11-30T19:15:00.000Z", remainingAttempts: 0 });
      renderModal();
      expect(screen.getByLabelText("Senha atual")).toBeDisabled();
      expect(screen.getByRole("button", { name: "Alterar senha" })).toBeDisabled();

      act(() => vi.advanceTimersByTime(15 * 60_000));

      expect(screen.getByLabelText("Senha atual")).toBeEnabled();
      expect(screen.getByRole("button", { name: "Alterar senha" })).toBeEnabled();
      expect(screen.queryByText(/Muitas tentativas incorretas/)).not.toBeInTheDocument();
    });

    it("aparelho adiantado: o 429 com o mesmo prazo rearma a faixa, em vez de calar a tela", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      // O aparelho esta 5 min adiantado: o prazo do contexto ja "venceu" aqui, mas o servidor ainda bloqueia.
      vi.setSystemTime(new Date("2026-11-30T19:20:00.000Z"));
      mockContext({ ...context, lockedUntil: "2026-11-30T19:15:00.000Z", remainingAttempts: 0 });
      mocks.change.mockResolvedValue({
        ok: false,
        error: "Muitas tentativas incorretas. Aguarde antes de tentar novamente.",
        lockedUntil: "2026-11-30T19:15:00.000Z",
        retryAfterSeconds: 900,
      });
      renderModal();
      await waitFor(() => expect(screen.getByLabelText("Senha atual")).toBeEnabled());
      fillValidForm();

      submit();

      expect(
        await screen.findByText(/Muitas tentativas incorretas\. Tente de novo às \d{2}:\d{2}\./),
      ).toBeInTheDocument();
      expect(screen.getByLabelText("Senha atual")).toBeDisabled();
      expect(screen.getByRole("button", { name: "Alterar senha" })).toBeDisabled();
    });

    it("429 de bloqueio já vencido no aparelho e sem retryAfterSeconds: mostra a mensagem da API", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      vi.setSystemTime(new Date("2026-11-30T19:20:00.000Z"));
      mocks.change.mockResolvedValue({
        ok: false,
        error: "Muitas tentativas incorretas. Aguarde antes de tentar novamente.",
        lockedUntil: "2026-11-30T19:15:00.000Z",
      });
      renderModal();
      fillValidForm();

      submit();

      expect(await screen.findByRole("alert")).toHaveTextContent("Muitas tentativas incorretas. Aguarde antes");
    });

    it("senha trocada mas sessão não gravada: avisa para entrar de novo e não deixa reenviar", async () => {
      mocks.change.mockResolvedValue({
        ok: false,
        passwordChanged: true,
        error: "Sua senha foi alterada, mas não conseguimos manter você conectado. Entre novamente com a nova senha.",
      });
      renderModal();
      fillValidForm();

      submit();

      expect(await screen.findByRole("alert")).toHaveTextContent("Sua senha foi alterada, mas não conseguimos");
      expect(screen.getByLabelText("Senha atual")).toBeDisabled();
      expect(screen.getByRole("button", { name: "Alterar senha" })).toBeDisabled();
    });
  });

  describe("esqueceu a senha atual", () => {
    function goToForgot() {
      fireEvent.click(screen.getByRole("button", { name: "Esqueceu a senha atual?" }));
    }

    it("leva ao passo de redefinir, com o e-mail da conta e a validade do link", () => {
      renderModal();

      goToForgot();

      expect(screen.getByRole("dialog", { name: "Redefinir pelo e-mail" })).toBeInTheDocument();
      expect(screen.getByText(/O link vale por 1 hora e só pode ser usado uma vez/)).toBeInTheDocument();
      expect(screen.getAllByText("marcos.oliveira@gmail.com").length).toBeGreaterThan(0);
    });

    it("Voltar retorna ao formulário", () => {
      renderModal();
      goToForgot();

      fireEvent.click(screen.getByRole("button", { name: /Voltar/ }));

      expect(screen.getByRole("dialog", { name: "Alterar senha" })).toBeInTheDocument();
      expect(screen.getByLabelText("Senha atual")).toBeInTheDocument();
    });

    it("Enviar link pede o link para o e-mail da conta e passa a Confira seu e-mail", async () => {
      mocks.requestReset.mockResolvedValue({ status: "success" });
      renderModal();
      goToForgot();

      fireEvent.click(screen.getByRole("button", { name: "Enviar link" }));

      expect(await screen.findByRole("dialog", { name: "Confira seu e-mail" })).toBeInTheDocument();
      expect(mocks.requestReset).toHaveBeenCalledWith();
      expect(screen.getByText("Reenviar em 1:00")).toBeInTheDocument();
    });

    it("falha no envio fica no passo, com a mensagem", async () => {
      mocks.requestReset.mockResolvedValue({ status: "error", message: "Muitas tentativas em pouco tempo." });
      renderModal();
      goToForgot();

      fireEvent.click(screen.getByRole("button", { name: "Enviar link" }));

      expect(await screen.findByRole("alert")).toHaveTextContent("Muitas tentativas em pouco tempo.");
      expect(screen.getByRole("dialog", { name: "Redefinir pelo e-mail" })).toBeInTheDocument();
    });

    it("libera o reenvio depois de 60 segundos e avisa com um toast", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      mocks.requestReset.mockResolvedValue({ status: "success" });
      renderModal();
      goToForgot();
      fireEvent.click(screen.getByRole("button", { name: "Enviar link" }));
      await screen.findByText("Reenviar em 1:00");

      // Um tique por vez: cada um so agenda o seguinte depois de renderizar.
      await Array.from({ length: 61 }).reduce<Promise<void>>(async (previous) => {
        await previous;
        await act(async () => {
          vi.advanceTimersByTime(1000);
        });
      }, Promise.resolve());

      const resend = await screen.findByRole("button", { name: "Reenviar link" });
      fireEvent.click(resend);

      await waitFor(() => expect(mocks.toast.success).toHaveBeenCalledWith("Link reenviado"));
      expect(mocks.requestReset).toHaveBeenCalledTimes(2);
      expect(await screen.findByText("Reenviar em 1:00")).toBeInTheDocument();
    });

    it("Concluir fecha o modal", async () => {
      mocks.requestReset.mockResolvedValue({ status: "success" });
      const { onClose } = renderModal();
      goToForgot();
      fireEvent.click(screen.getByRole("button", { name: "Enviar link" }));

      fireEvent.click(await screen.findByRole("button", { name: "Concluir" }));

      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  describe("fechar", () => {
    it("fecha com Esc e pelo botão Cancelar", () => {
      const { onClose } = renderModal();

      fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

      expect(onClose).toHaveBeenCalledTimes(2);
    });

    it("descarta o que foi digitado ao fechar: reabrir mostra os campos vazios", () => {
      const onClose = vi.fn();
      const { rerender } = render(<ChangePasswordModal open onClose={onClose} />);
      fillValidForm();
      fireEvent.click(screen.getByRole("checkbox"));

      rerender(<ChangePasswordModal open={false} onClose={onClose} />);
      rerender(<ChangePasswordModal open onClose={onClose} />);

      expect(screen.getByLabelText("Senha atual")).toHaveValue("");
      expect(screen.getByLabelText("Nova senha")).toHaveValue("");
      expect(screen.getByLabelText("Confirme a nova senha")).toHaveValue("");
      expect(screen.getByRole("checkbox")).toHaveAttribute("aria-checked", "true");
    });

    it("devolve o foco ao gatilho informado, que não é quem tinha o foco ao abrir", async () => {
      const trigger = document.createElement("button");
      document.body.append(trigger);
      const ref = { current: trigger };
      const onClose = vi.fn();
      const { rerender } = render(<ChangePasswordModal open onClose={onClose} returnFocusRef={ref} />);

      rerender(<ChangePasswordModal open={false} onClose={onClose} returnFocusRef={ref} />);

      await waitFor(() => expect(trigger).toHaveFocus());
      trigger.remove();
    });
  });

  it("não aparece sem ninguém na sessão", () => {
    mocks.useAuth.mockReturnValue({ user: null, isAuthenticated: false });
    renderModal();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("mostra o aviso de que a sessão atual continua", () => {
    renderModal();
    const dialog = screen.getByRole("dialog");

    expect(within(dialog).getByText("Você continua conectado aqui")).toBeInTheDocument();
  });
});
