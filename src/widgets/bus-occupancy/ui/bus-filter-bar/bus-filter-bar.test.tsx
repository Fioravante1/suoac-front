import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { BUS_FILTERS } from "@/entities/bus";

import { FRIDAY } from "../../occupancy-testing";

import { BusFilterBar } from "./bus-filter-bar";

function renderBar(page?: number, filter: (typeof BUS_FILTERS)[keyof typeof BUS_FILTERS] = BUS_FILTERS.ALL) {
  const onFilterChange = vi.fn();
  const onPageChange = vi.fn();
  const pagination = page ? { page, totalPages: 2, onPageChange } : undefined;
  render(<BusFilterBar buses={FRIDAY.buses} filter={filter} onFilterChange={onFilterChange} pagination={pagination} />);

  return { onFilterChange, onPageChange };
}

describe("BusFilterBar", () => {
  it("mostra a contagem de cada filtro e avisa a escolha", () => {
    const { onFilterChange } = renderBar();

    expect(screen.getByRole("button", { name: "Todos 6" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Com vagas 2" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lotados 4" }));

    expect(onFilterChange).toHaveBeenCalledWith(BUS_FILTERS.FULL);
  });

  it("não tem setas no carrossel", () => {
    renderBar();

    expect(screen.queryByRole("button", { name: "Próximos ônibus" })).not.toBeInTheDocument();
  });

  it("na primeira página só avança", () => {
    const { onPageChange } = renderBar(1);

    expect(screen.getByText("1–4 de 6")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ônibus anteriores" }));
    expect(onPageChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Próximos ônibus" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("na última página só volta", () => {
    renderBar(2);

    expect(screen.getByText("5–6 de 6")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Próximos ônibus" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "Ônibus anteriores" })).not.toHaveAttribute("aria-disabled");
  });
});
