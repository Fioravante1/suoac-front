import { fireEvent, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

import type { VoluntaryChangePasswordValues } from "../../model/voluntary-change-password-schema";
import { PasswordChangeFormStep, type ShakeField } from "./password-change-form-step";

type HarnessProps = Readonly<{
  lockedUntil?: string | null;
  isFrozen?: boolean;
  serverError?: string | null;
  shakeField?: ShakeField | null;
  onForgotPassword?: () => void;
}>;

function Harness({
  lockedUntil = null,
  isFrozen = false,
  serverError = null,
  shakeField = null,
  onForgotPassword = vi.fn(),
}: HarnessProps) {
  const form = useForm<VoluntaryChangePasswordValues>({
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "", revokeOtherSessions: true },
  });

  return (
    <PasswordChangeFormStep
      formId="form-1"
      form={form}
      email="marcos@gmail.com"
      context={undefined}
      isContextLoading={false}
      lockedUntil={lockedUntil}
      isFrozen={isFrozen}
      serverError={serverError}
      shakeField={shakeField}
      now={new Date()}
      onShakeEnd={vi.fn()}
      onSubmit={(event) => event.preventDefault()}
      onForgotPassword={onForgotPassword}
    />
  );
}

describe("PasswordChangeFormStep", () => {
  it("liga o formulário ao botão do rodapé pelo id", () => {
    const { container } = render(<Harness />);

    expect(container.querySelector("form")).toHaveAttribute("id", "form-1");
  });

  it("deixa os campos para o gerenciador de senhas com os autocompletes certos", () => {
    render(<Harness />);

    expect(screen.getByLabelText("Senha atual")).toHaveAttribute("autocomplete", "current-password");
    expect(screen.getByLabelText("Nova senha")).toHaveAttribute("autocomplete", "new-password");
    expect(screen.getByLabelText("Confirme a nova senha")).toHaveAttribute("autocomplete", "new-password");
    expect(screen.getByDisplayValue("marcos@gmail.com")).toHaveAttribute("autocomplete", "username");
  });

  it("Esqueceu a senha atual? chama quem decide o passo", () => {
    const onForgotPassword = vi.fn();
    render(<Harness onForgotPassword={onForgotPassword} />);

    fireEvent.click(screen.getByRole("button", { name: "Esqueceu a senha atual?" }));

    expect(onForgotPassword).toHaveBeenCalledOnce();
  });

  it("bloqueado: desabilita os campos e oferece redefinir pelo e-mail", () => {
    const onForgotPassword = vi.fn();
    render(<Harness lockedUntil="2026-11-30T19:50:00.000Z" onForgotPassword={onForgotPassword} />);

    expect(screen.getByLabelText("Senha atual")).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("Muitas tentativas incorretas");

    fireEvent.click(screen.getByRole("button", { name: "Redefinir pelo e-mail" }));
    expect(onForgotPassword).toHaveBeenCalledOnce();
  });

  it("sem o ou redefina na faixa: o botão já oferece a redefinição", () => {
    render(<Harness lockedUntil="2026-11-30T22:50:00.000Z" />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      /^Muitas tentativas incorretas\. Tente de novo às \d{2}:\d{2}\.Redefinir pelo e-mail$/,
    );
  });

  it("congelado (senha já trocada, sessão não gravada): campos e card desabilitados, sem faixa de bloqueio", () => {
    render(<Harness isFrozen />);

    expect(screen.getByLabelText("Senha atual")).toBeDisabled();
    expect(screen.getByRole("checkbox")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Redefinir pelo e-mail" })).not.toBeInTheDocument();
  });

  it("o texto de apoio do card vai na descrição, não no nome do checkbox", () => {
    render(<Harness />);
    const card = screen.getByRole("checkbox", { name: "Desconectar os outros dispositivos" });

    expect(card).toHaveAccessibleDescription(/dispositivos onde você entrou/);
  });

  it("mostra a falha do servidor no topo", () => {
    render(<Harness serverError="Não foi possível alterar a senha." />);

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível alterar a senha.");
  });

  it("balança só o campo que a API recusou", () => {
    // O fim da animação (`onAnimationEnd`) nao e testavel aqui: o jsdom nao expoe `animation` no estilo,
    // e o React deixa de registrar o evento. Fica a cargo do E2E e da revisao visual.
    render(<Harness shakeField="currentPassword" />);

    expect(screen.getByLabelText("Senha atual").closest('[class*="shake"]')).not.toBeNull();
    expect(screen.getByLabelText("Nova senha").closest('[class*="shake"]')).toBeNull();
    expect(screen.getByLabelText("Confirme a nova senha").closest('[class*="shake"]')).toBeNull();
  });

  it("marca o card de desconectar como checkbox e o alterna", () => {
    render(<Harness />);
    const card = screen.getByRole("checkbox");

    expect(card).toHaveAttribute("aria-checked", "true");
    fireEvent.click(card);
    expect(card).toHaveAttribute("aria-checked", "false");
  });
});
