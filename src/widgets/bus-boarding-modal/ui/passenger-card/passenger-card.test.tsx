import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LUCIA } from "../../boarding-testing";

import { PassengerCard } from "./passenger-card";

function renderCard(props: Partial<Parameters<typeof PassengerCard>[0]> = {}) {
  render(
    <PassengerCard
      passenger={LUCIA}
      tripText="Sex · Dom"
      canSwap
      isDayFull={false}
      canRegisterPayment
      isOpeningPayment={false}
      onSwap={vi.fn()}
      onRegisterPayment={vi.fn()}
      onClose={vi.fn()}
      {...props}
    />,
  );
}

describe("PassengerCard", () => {
  it.each([
    ["PENDING", true],
    ["PARTIAL", true],
    ["PAID", false],
    ["EXEMPT", false],
  ] as const)("com o pagamento %s, oferece registrar: %s", (paymentStatus, isOffered) => {
    renderCard({ passenger: { ...LUCIA, paymentStatus } });

    expect(screen.queryAllByRole("button", { name: "Registrar pagamento" })).toHaveLength(isOffered ? 1 : 0);
  });

  it("fora do evento aberto, não oferece registrar pagamento a quem deve", () => {
    renderCard({ canRegisterPayment: false });

    expect(screen.queryByRole("button", { name: "Registrar pagamento" })).not.toBeInTheDocument();
  });

  it("explica o dia lotado só a quem poderia trocar", () => {
    renderCard({ canSwap: false, isDayFull: true });

    expect(screen.queryByText(/Todos os ônibus deste dia estão lotados/)).not.toBeInTheDocument();
  });
});
