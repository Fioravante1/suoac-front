import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Congregation } from "@/entities/congregation";

import { EventCongregationsField } from "./event-congregations-field";

const congregations: Congregation[] = [
  {
    id: "c-1",
    name: "Jardim das Flores",
    code: "31245",
    email: null,
    city: "Campinas",
    isActive: true,
    circuitId: "circuit-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "c-2",
    name: "São José",
    code: "48900",
    email: null,
    city: "Paulínia",
    isActive: true,
    circuitId: "circuit-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

describe("EventCongregationsField", () => {
  it("mostra esqueleto enquanto carrega e suprime erro de seleção vazia", () => {
    render(
      <EventCongregationsField
        congregations={[]}
        selectedIds={[]}
        enrolledByCongregation={{}}
        isLoading
        isError={false}
        onRetry={vi.fn()}
        onChange={vi.fn()}
        error="Marque pelo menos uma congregação."
      />,
    );

    expect(screen.getByRole("status", { name: "Carregando congregações" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("mostra erro de carregamento com botão Tentar de novo", () => {
    const onRetry = vi.fn();
    render(
      <EventCongregationsField
        congregations={[]}
        selectedIds={[]}
        enrolledByCongregation={{}}
        isLoading={false}
        isError
        onRetry={onRetry}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(/Não foi possível carregar as congregações/);
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("abre o seletor ao clicar na linha de resumo e aplica a confirmação", () => {
    const onChange = vi.fn();
    render(
      <EventCongregationsField
        congregations={congregations}
        selectedIds={["c-1", "c-2"]}
        enrolledByCongregation={{}}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Congregações participantes.*As 2 participam.*Escolher/ }));

    const dialog = screen.getByRole("dialog", { name: "Congregações participantes" });
    fireEvent.click(within(dialog).getByRole("checkbox", { name: /São José/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Confirmar 1" }));

    expect(onChange).toHaveBeenCalledWith(["c-1"]);
  });

  it("mostra erro inline quando nenhuma congregação está marcada e exibe a nota informativa", () => {
    render(
      <EventCongregationsField
        congregations={congregations}
        selectedIds={[]}
        enrolledByCongregation={{}}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Marque pelo menos uma congregação. Para todas participarem, ligue a opção acima.",
    );
    expect(screen.getByRole("note")).toHaveTextContent(/Quem ficar de fora não vê o evento/);
  });

  it("devolve o foco ao botão de resumo ao fechar o seletor", async () => {
    render(
      <EventCongregationsField
        congregations={congregations}
        selectedIds={["c-1", "c-2"]}
        enrolledByCongregation={{}}
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        onChange={vi.fn()}
      />,
    );

    const trigger = screen.getByRole("button", { name: /Congregações participantes.*Escolher/ });
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Congregações participantes" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    await Promise.resolve();

    expect(trigger).toHaveFocus();
  });
});
