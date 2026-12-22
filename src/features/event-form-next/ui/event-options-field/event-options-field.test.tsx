import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Congregation } from "@/entities/congregation";

import { EventOptionsField } from "./event-options-field";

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
];

describe("EventOptionsField", () => {
  it("mantém ônibus e avisos em breve e libera o interruptor de congregações participantes", () => {
    const onToggleAll = vi.fn();
    render(
      <EventOptionsField
        allCongregations
        congregations={congregations}
        selectedCongregationIds={[]}
        enrolledByCongregation={{}}
        isCongregationsLoading={false}
        isCongregationsError={false}
        onRetryCongregations={vi.fn()}
        onToggleAllCongregations={onToggleAll}
        onChangeCongregationIds={vi.fn()}
      />,
    );

    expect(screen.getByRole("group", { name: "Ônibus por dia" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Lugares por ônibus" })).toBeInTheDocument();
    expect(screen.getByText("46")).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Avisar coordenadores ao publicar" })).toBeDisabled();
    expect(screen.getAllByText("Em breve")).toHaveLength(3);

    const switchControl = screen.getByRole("switch", { name: "Todas as congregações participam" });
    expect(switchControl).toBeEnabled();
    expect(switchControl).toHaveAttribute("aria-checked", "true");

    fireEvent.click(switchControl);
    expect(onToggleAll).toHaveBeenCalledWith(false);
  });

  it("mostra o seletor de congregações quando o interruptor geral está desligado", () => {
    render(
      <EventOptionsField
        allCongregations={false}
        congregations={congregations}
        selectedCongregationIds={["c-1"]}
        enrolledByCongregation={{}}
        isCongregationsLoading={false}
        isCongregationsError={false}
        onRetryCongregations={vi.fn()}
        onToggleAllCongregations={vi.fn()}
        onChangeCongregationIds={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("Buscar congregação")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Jardim das Flores/ })).toBeChecked();
  });

  it("exibe erro da API mesmo quando o interruptor de todas as congregações está ligado", () => {
    render(
      <EventOptionsField
        allCongregations
        congregations={congregations}
        selectedCongregationIds={[]}
        enrolledByCongregation={{}}
        isCongregationsLoading={false}
        isCongregationsError={false}
        onRetryCongregations={vi.fn()}
        onToggleAllCongregations={vi.fn()}
        onChangeCongregationIds={vi.fn()}
        congregationsError="Este campo não pode mais ser alterado neste status."
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Este campo não pode mais ser alterado neste status.");
  });
});
