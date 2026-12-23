import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PanelAction } from "./panel-action";

describe("PanelAction", () => {
  it("chama a ação ao clicar", () => {
    const onClick = vi.fn();
    render(<PanelAction label="Adicionar ônibus" onClick={onClick} />);

    fireEvent.click(screen.getByRole("button", { name: "Adicionar ônibus" }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it("aparece desativada, com Em breve, quando a página ainda não tem a ação", () => {
    render(<PanelAction label="Adicionar ônibus" />);

    expect(screen.getByRole("button", { name: /Adicionar ônibus.*Em breve/ })).toHaveAttribute("aria-disabled", "true");
  });

  it("vira link quando leva a outra tela", () => {
    render(<PanelAction label="Ver congregação" href="/congregations" />);

    expect(screen.getByRole("link", { name: "Ver congregação" })).toHaveAttribute("href", "/congregations");
    expect(screen.queryByText("Em breve")).not.toBeInTheDocument();
  });

  it("diz a que se refere quando o rótulo se repete", () => {
    render(
      <>
        <p id="subject">128 pagamentos pendentes</p>
        <PanelAction label="Ver pendentes" onClick={vi.fn()} describedBy="subject" />
      </>,
    );

    expect(screen.getByRole("button", { name: "Ver pendentes" })).toHaveAccessibleDescription(
      "128 pagamentos pendentes",
    );
  });
});
