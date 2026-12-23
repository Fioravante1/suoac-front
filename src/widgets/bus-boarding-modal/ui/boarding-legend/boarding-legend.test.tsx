import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PaymentLegend, SwapLegend } from "./boarding-legend";

const getItems = () => screen.getAllByRole("listitem").map((item) => item.textContent);

describe("legendas do embarque", () => {
  it("explica os quatro status do pagamento", () => {
    render(<PaymentLegend />);

    expect(getItems()).toEqual(["Pago", "Parcial", "Pendente", "Isento"]);
  });

  it("explica as poltronas durante a troca", () => {
    render(<SwapLegend />);

    expect(getItems()).toEqual(["Livre", "Atual", "Ocupada"]);
  });
});
