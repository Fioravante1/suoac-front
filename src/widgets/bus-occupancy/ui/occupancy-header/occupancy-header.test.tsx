import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { OccupancyHeader } from "./occupancy-header";

describe("OccupancyHeader", () => {
  it("mostra só o título quando nada mais é pedido", () => {
    render(<OccupancyHeader titleId="title" />);

    expect(screen.getByRole("heading", { name: "Ocupação dos ônibus" })).toHaveAttribute("id", "title");
    expect(screen.queryByText("Ocupado")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("mostra o apoio, a legenda e o atalho para a tela Ônibus", () => {
    render(<OccupancyHeader titleId="title" hint="Sábado, 14/11" hasLegend hasBusesLink />);

    expect(screen.getByText("Sábado, 14/11")).toBeInTheDocument();
    expect(screen.getByText("Ocupado")).toBeInTheDocument();
    expect(screen.getByText("Livre")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver todos os ônibus" })).toHaveAttribute("href", "/buses");
  });
});
