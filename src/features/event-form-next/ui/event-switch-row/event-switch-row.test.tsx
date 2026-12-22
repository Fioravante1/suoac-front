import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EventSwitchRow } from "./event-switch-row";

describe("EventSwitchRow", () => {
  it("é um interruptor desabilitado, ligado ou desligado, com a descrição e o aviso Em breve", () => {
    const { rerender } = render(<EventSwitchRow label="Todas participam" description="Desligue para escolher" isOn />);

    const control = screen.getByRole("switch", { name: "Todas participam" });

    expect(control).toBeDisabled();
    expect(control).toHaveAttribute("aria-checked", "true");
    expect(control).toHaveAccessibleDescription("Desligue para escolher");
    expect(screen.getByText("Em breve")).toBeInTheDocument();

    rerender(<EventSwitchRow label="Todas participam" description="Desligue para escolher" isOn={false} />);

    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "false");
  });

  it("permite alternar quando recebe onChange e oculta o selo Em breve", () => {
    const onChange = vi.fn();
    render(<EventSwitchRow label="Todas participam" description="Desligue para escolher" isOn onChange={onChange} />);

    const control = screen.getByRole("switch", { name: "Todas participam" });

    expect(control).toBeEnabled();
    expect(screen.queryByText("Em breve")).not.toBeInTheDocument();

    fireEvent.click(control);
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it("exibe o aviso de trava quando hint é informado", () => {
    render(
      <EventSwitchRow
        label="Todas participam"
        description="Desligue para escolher"
        isOn
        onChange={vi.fn()}
        disabled
        hint="Não pode ser alterado neste status."
      />,
    );

    const control = screen.getByRole("switch", { name: "Todas participam" });
    expect(control).toBeDisabled();
    expect(control).toHaveAccessibleDescription("Não pode ser alterado neste status.");
  });
});
