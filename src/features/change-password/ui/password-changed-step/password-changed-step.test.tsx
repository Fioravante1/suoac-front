import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PasswordChangedStep } from "./password-changed-step";

// Instantes com `Z`, nao `new Date(ano, mes, ...)`: o componente formata no fuso do Brasil, e o construtor
// local depende do fuso da maquina (passava em Sao Paulo e quebrava no CI, que roda em UTC).
const now = new Date("2026-11-30T18:00:00.000Z");
const changedAt = "2026-11-30T17:30:00.000Z";

describe("PasswordChangedStep", () => {
  it("anuncia a conclusão como status e resume a conta, os dispositivos e a hora", () => {
    render(
      <PasswordChangedStep
        email="marcos@gmail.com"
        outcome={{ requestedRevoke: true, revokedSessionsCount: 2, changedAt }}
        now={now}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Sua senha foi alterada");
    expect(screen.getByText("marcos@gmail.com")).toBeInTheDocument();
    expect(screen.getByText("2 desconectados")).toBeInTheDocument();
    expect(screen.getByText("Hoje, 14:30")).toBeInTheDocument();
    expect(screen.getByText(/e-mail de segurança/)).toBeInTheDocument();
  });

  it("usa o singular com um dispositivo", () => {
    render(
      <PasswordChangedStep
        email="marcos@gmail.com"
        outcome={{ requestedRevoke: true, revokedSessionsCount: 1, changedAt }}
        now={now}
      />,
    );

    expect(screen.getByText("1 desconectado")).toBeInTheDocument();
  });

  it("diz que os outros foram mantidos quando a pessoa não pediu para desconectar", () => {
    render(
      <PasswordChangedStep
        email="marcos@gmail.com"
        outcome={{ requestedRevoke: false, revokedSessionsCount: 0, changedAt }}
        now={now}
      />,
    );

    expect(screen.getByText("Mantidos conectados")).toBeInTheDocument();
  });

  it("não inventa desconexão quando não havia outro dispositivo", () => {
    render(
      <PasswordChangedStep
        email="marcos@gmail.com"
        outcome={{ requestedRevoke: true, revokedSessionsCount: 0, changedAt }}
        now={now}
      />,
    );

    expect(screen.getByText("Nenhum outro estava conectado")).toBeInTheDocument();
  });
});
