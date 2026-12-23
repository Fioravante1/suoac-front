import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { BoardingAction } from "./boarding-action";

describe("BoardingAction", () => {
  it("sem ação aparece desativada, com 'Em breve'", () => {
    render(<BoardingAction label="Exportar" />);

    expect(screen.getByRole("button", { name: /Exportar\s*Em breve/ })).toHaveAttribute("aria-disabled", "true");
  });

  it("ocupada não repete a ação nem perde o foco", () => {
    const onClick = vi.fn();
    const { rerender } = render(<BoardingAction label="Confirmar" onClick={onClick} />);
    const button = screen.getByRole("button", { name: "Confirmar" });
    button.focus();
    fireEvent.click(button);

    rerender(<BoardingAction label="Confirmar" onClick={onClick} isBusy />);
    fireEvent.click(button);

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute("aria-busy", "true");
  });
});
