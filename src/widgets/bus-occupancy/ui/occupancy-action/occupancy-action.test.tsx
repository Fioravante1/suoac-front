import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { OccupancyAction } from "./occupancy-action";

describe("OccupancyAction", () => {
  it("chama a ação ao clicar", () => {
    const onClick = vi.fn();
    render(<OccupancyAction label="Adicionar ônibus" onClick={onClick} />);

    fireEvent.click(screen.getByRole("button", { name: "Adicionar ônibus" }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it("aparece desativada, com Em breve, quando a página ainda não tem a ação", () => {
    render(<OccupancyAction label="Adicionar ônibus" />);

    expect(screen.getByRole("button", { name: /Adicionar ônibus.*Em breve/ })).toHaveAttribute("aria-disabled", "true");
  });
});
