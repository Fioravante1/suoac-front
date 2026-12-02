import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EventStepperRow } from "./event-stepper-row";

describe("EventStepperRow", () => {
  it("mostra o rótulo, a descrição, o valor e o aviso Em breve", () => {
    render(<EventStepperRow label="Lugares por ônibus" description="Padrão para novos ônibus" value="46" />);

    const group = screen.getByRole("group", { name: "Lugares por ônibus" });

    expect(group).toHaveAccessibleDescription("Padrão para novos ônibus");
    expect(screen.getByText("46")).toBeInTheDocument();
    expect(screen.getByText("Em breve")).toBeInTheDocument();
  });

  it("deixa diminuir e aumentar desabilitados", () => {
    render(<EventStepperRow label="Ônibus por dia" description="Pode ajustar depois" value="—" isFirst />);

    expect(screen.getByRole("button", { name: "Diminuir ônibus por dia" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Aumentar ônibus por dia" })).toBeDisabled();
  });
});
