import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { SessionExpiredOverlay } from "./session-expired-overlay";

describe("SessionExpiredOverlay", () => {
  it("exibe a mensagem de sessão expirada e o redirecionamento", () => {
    render(<SessionExpiredOverlay />);

    expect(screen.getByText("Sua sessão expirou")).toBeInTheDocument();
    expect(screen.getByText("Redirecionando para o login…")).toBeInTheDocument();
  });

  it.each([
    ["account-switched", "Outra conta entrou neste navegador"],
    ["signed-out", "Você saiu da sua conta em outra aba"],
  ] as const)("explica o motivo %s", (reason, title) => {
    render(<SessionExpiredOverlay reason={reason} />);

    expect(screen.getByText(title)).toBeInTheDocument();
    expect(screen.queryByText("Sua sessão expirou")).not.toBeInTheDocument();
  });

  it("anuncia o estado para leitores de tela", () => {
    render(<SessionExpiredOverlay />);

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Carregando" })).toBeInTheDocument();
  });
});
