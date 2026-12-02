import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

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
});
