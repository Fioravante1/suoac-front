import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Congregation } from "@/entities/congregation";

import { EventCongregationsPicker } from "./event-congregations-picker";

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

describe("EventCongregationsPicker", () => {
  it("não renderiza fechado", () => {
    render(
      <EventCongregationsPicker
        open={false}
        congregations={congregations}
        selectedIds={["c-1", "c-2"]}
        enrolledByCongregation={{}}
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("só grava a escolha ao confirmar e descarta o rascunho ao cancelar", () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();

    render(
      <EventCongregationsPicker
        open
        congregations={congregations}
        selectedIds={["c-1", "c-2"]}
        enrolledByCongregation={{}}
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    );

    const dialog = screen.getByRole("dialog", { name: "Congregações participantes" });
    fireEvent.click(within(dialog).getByRole("checkbox", { name: /São José/ }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(within(dialog).getByRole("button", { name: "Confirmar 1" })).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Cancelar" }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("confirma a seleção e fecha quando há pelo menos uma marcada", () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();

    render(
      <EventCongregationsPicker
        open
        congregations={congregations}
        selectedIds={["c-1", "c-2"]}
        enrolledByCongregation={{}}
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    );

    const dialog = screen.getByRole("dialog", { name: "Congregações participantes" });
    fireEvent.click(within(dialog).getByRole("checkbox", { name: /São José/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Confirmar 1" }));

    expect(onConfirm).toHaveBeenCalledWith(["c-1"]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("mostra erro inline e mantém o seletor aberto ao tentar confirmar com zero marcadas", () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();

    render(
      <EventCongregationsPicker
        open
        congregations={congregations}
        selectedIds={["c-1", "c-2"]}
        enrolledByCongregation={{}}
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    );

    const dialog = screen.getByRole("dialog", { name: "Congregações participantes" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Desmarcar todas" }));

    expect(within(dialog).getByRole("alert")).toHaveTextContent("Marque pelo menos uma congregação para confirmar.");
    fireEvent.click(within(dialog).getByRole("button", { name: "Confirmar" }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("exibe o nome do evento como subtítulo e opera em modo somente-leitura quando desabilitado", () => {
    const onClose = vi.fn();

    render(
      <EventCongregationsPicker
        open
        congregations={congregations}
        selectedIds={["c-1"]}
        enrolledByCongregation={{}}
        eventTitle="Congresso Regional 2026"
        disabled
        onConfirm={vi.fn()}
        onClose={onClose}
      />,
    );

    const dialog = screen.getByRole("dialog", { name: "Congregações participantes" });
    expect(within(dialog).getByText("Congresso Regional 2026")).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: /Confirmar/ })).not.toBeInTheDocument();
    expect(within(dialog).getByRole("checkbox", { name: /Jardim das Flores/ })).toBeDisabled();

    const closeButtons = within(dialog).getAllByRole("button", { name: "Fechar" });
    expect(closeButtons).toHaveLength(2);
    fireEvent.click(closeButtons[1]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
