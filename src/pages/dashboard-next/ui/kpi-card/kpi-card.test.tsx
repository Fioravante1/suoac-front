import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { KpiCard } from "./kpi-card";

const INDICATOR = { label: "Recebido", value: "R$ 670", detail: "67% de R$ 1.000", tone: "primary" } as const;

describe("KpiCard", () => {
  it("vira link quando tem destino", () => {
    render(<KpiCard label="Recebido" indicator={INDICATOR} href="/financial" />);

    expect(screen.getByRole("link", { name: /Recebido.*R\$ 670/ })).toHaveAttribute("href", "/financial");
  });

  it("é só leitura sem destino", () => {
    render(<KpiCard label="Recebido" indicator={INDICATOR} />);

    expect(screen.getByText("R$ 670")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("anuncia o carregamento com o nome do indicador", () => {
    render(<KpiCard label="Recebido" indicator={undefined} href="/financial" />);

    expect(screen.getByRole("status", { name: "Carregando: Recebido" })).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("deixa tentar de novo na falha", () => {
    const onRetry = vi.fn();
    render(<KpiCard label="Recebido" indicator={undefined} hasFailed onRetry={onRetry} href="/financial" />);

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar.");
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente: Recebido" }));

    expect(onRetry).toHaveBeenCalledOnce();
    expect(screen.getByRole("group", { name: "Recebido" })).toHaveFocus();
  });

  it("guarda o foco da nova tentativa até o resultado, mesmo quando ele é um link", () => {
    const { rerender } = render(<KpiCard label="Recebido" indicator={undefined} hasFailed href="/financial" />);
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente: Recebido" }));

    rerender(<KpiCard label="Recebido" indicator={undefined} href="/financial" />);
    rerender(<KpiCard label="Recebido" indicator={INDICATOR} href="/financial" />);

    expect(screen.getByRole("link")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Recebido" })).toHaveFocus();
  });
});
