import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { OCCUPANCY_DAY_STATUSES } from "@/entities/bus";

import { SUNDAY } from "../../occupancy-testing";

import { OccupancyEmptyState } from "./occupancy-empty-state";

describe("OccupancyEmptyState", () => {
  it("convida a adicionar ônibus no dia que não tem nenhum", () => {
    const onAddBus = vi.fn();
    render(<OccupancyEmptyState isDesktop day={SUNDAY} canAddBus onAddBus={onAddBus} />);

    expect(screen.getByRole("heading", { name: "Nenhum ônibus no domingo" })).toBeInTheDocument();
    expect(screen.getByText(/são pelo menos 3 ônibus/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Adicionar ônibus" }));

    expect(onAddBus).toHaveBeenCalledOnce();
  });

  it("não oferece a ação quando o evento não aceita ônibus", () => {
    render(<OccupancyEmptyState isDesktop day={SUNDAY} canAddBus={false} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("explica o dia cancelado, sem ação", () => {
    render(<OccupancyEmptyState isDesktop day={{ ...SUNDAY, status: OCCUPANCY_DAY_STATUSES.CANCELLED }} canAddBus />);

    expect(screen.getByRole("heading", { name: "Domingo, 25/10, foi cancelado" })).toBeInTheDocument();
    expect(screen.getByText(/As poltronas foram liberadas/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
