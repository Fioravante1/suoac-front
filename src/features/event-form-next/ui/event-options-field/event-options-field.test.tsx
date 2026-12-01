import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EventOptionsField } from "./event-options-field";

describe("EventOptionsField", () => {
  it("mostra os quatro controles do desenho, cada um com 'Em breve'", () => {
    render(<EventOptionsField />);

    expect(screen.getByRole("group", { name: "Ônibus por dia" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Lugares por ônibus" })).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Todas as congregações participam" })).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Avisar coordenadores ao publicar" })).toBeInTheDocument();
    expect(screen.getAllByText("Em breve")).toHaveLength(4);
  });

  it("deixa todos desabilitados e mostra o padrão de 46 lugares", () => {
    render(<EventOptionsField />);

    screen.getAllByRole("button").forEach((button) => expect(button).toBeDisabled());
    expect(screen.getByText("46")).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Todas as congregações participam" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });
});
