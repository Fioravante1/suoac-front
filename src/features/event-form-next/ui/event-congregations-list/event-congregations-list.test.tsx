import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Congregation } from "@/entities/congregation";

import { EventCongregationsList } from "./event-congregations-list";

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
  {
    id: "c-3",
    name: "Vila Nova",
    code: "50120",
    email: null,
    city: null,
    isActive: true,
    circuitId: "circuit-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

describe("EventCongregationsList", () => {
  it("filtra por nome, código ou cidade sem acento e oferece Limpar busca no vazio", () => {
    render(
      <EventCongregationsList
        congregations={congregations}
        selectedIds={["c-1", "c-2", "c-3"]}
        enrolledByCongregation={{}}
        onChange={vi.fn()}
        layout="desktop"
      />,
    );

    const search = screen.getByLabelText("Buscar congregação");
    fireEvent.change(search, { target: { value: "paulinia" } });

    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
    expect(screen.getByText("São José")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Desmarcar a encontrada" })).toBeInTheDocument();

    fireEvent.change(search, { target: { value: "inexistente" } });

    expect(screen.getByText("Nenhuma congregação encontrada")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Marcar/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Limpar busca" }));

    expect(screen.getByRole("list", { name: "Congregações participantes" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("As 3 marcadas");
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
  });

  it("trava congregações com inscritos e impede que Desmarcar todas as tire da lista", () => {
    const onChange = vi.fn();
    render(
      <EventCongregationsList
        congregations={congregations}
        selectedIds={["c-1", "c-2", "c-3"]}
        enrolledByCongregation={{ "c-1": 38 }}
        onChange={onChange}
        layout="desktop"
      />,
    );

    expect(screen.getByRole("note")).toHaveTextContent(/1 congregação já tem passageiros inscritos/);
    expect(screen.getByText("38 inscritos")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Jardim das Flores/ })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: /São José/ })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Desmarcar todas" }));

    expect(onChange).toHaveBeenCalledWith(["c-1"]);
  });

  it("permite remarcar congregação desmarcada que ganhou inscritos (sem deadlock após 422)", () => {
    const onChange = vi.fn();
    render(
      <EventCongregationsList
        congregations={congregations}
        selectedIds={["c-2"]}
        enrolledByCongregation={{ "c-1": 12 }}
        onChange={onChange}
        layout="desktop"
      />,
    );

    const checkbox = screen.getByRole("checkbox", { name: /Jardim das Flores.*12 inscritos/ });
    expect(checkbox).not.toBeChecked();
    expect(checkbox).toBeEnabled();

    fireEvent.click(checkbox);
    expect(onChange).toHaveBeenCalledWith(["c-1", "c-2"]);
  });

  it("oculta o aviso âmbar de travas quando a lista está em modo somente-leitura", () => {
    render(
      <EventCongregationsList
        congregations={congregations}
        selectedIds={["c-1", "c-2"]}
        enrolledByCongregation={{ "c-1": 10 }}
        onChange={vi.fn()}
        layout="desktop"
        disabled
      />,
    );

    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });

  it("usa um único botão em lote no layout compacto e alterna entre desmarcar e marcar", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <EventCongregationsList
        congregations={congregations}
        selectedIds={["c-1", "c-2", "c-3"]}
        enrolledByCongregation={{}}
        onChange={onChange}
        layout="compact"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Desmarcar todas" }));
    expect(onChange).toHaveBeenLastCalledWith([]);

    rerender(
      <EventCongregationsList
        congregations={congregations}
        selectedIds={[]}
        enrolledByCongregation={{}}
        onChange={onChange}
        layout="compact"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Marcar todas" }));
    expect(onChange).toHaveBeenLastCalledWith(["c-1", "c-2", "c-3"]);
  });
});
