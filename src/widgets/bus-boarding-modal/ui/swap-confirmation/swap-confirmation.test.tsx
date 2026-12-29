import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SwapConfirmation } from "./swap-confirmation";

const origin = { busId: "bus-3", busNumber: 3, seatNumber: 14 };
const target = { ...origin, seatNumber: 19 };

function renderConfirmation(isSaving: boolean) {
  const handlers = { onChooseAnother: vi.fn(), onConfirm: vi.fn() };
  render(
    <SwapConfirmation
      origin={origin}
      target={target}
      date="2026-10-23T00:00:00.000Z"
      isSaving={isSaving}
      {...handlers}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Escolher outra" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar troca" }));

  return handlers;
}

describe("SwapConfirmation", () => {
  it("diz de onde para onde e que vale só naquele dia", () => {
    const { onChooseAnother, onConfirm } = renderConfirmation(false);

    expect(screen.getByRole("status")).toHaveTextContent("Poltrona 14 → Poltrona 19");
    expect(screen.getByRole("status")).toHaveTextContent("Continua no ônibus 3 · só na sexta-feira, 23/10");
    expect(onChooseAnother).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("não confirma duas vezes", () => {
    const { onChooseAnother, onConfirm } = renderConfirmation(true);

    expect(onChooseAnother).not.toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
