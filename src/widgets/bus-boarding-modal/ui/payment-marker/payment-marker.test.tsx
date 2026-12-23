import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PAYMENT_TONE_CLASS, PaymentMarker } from "./payment-marker";

describe("PaymentMarker", () => {
  it("leva o status para o CSS e fica fora do leitor de tela, que já ouve o texto", () => {
    const { container } = render(<PaymentMarker status="PENDING" />);

    expect(container.firstChild).toHaveAttribute("data-payment", "PENDING");
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
    expect(container.firstChild).toHaveClass(PAYMENT_TONE_CLASS);
  });
});
