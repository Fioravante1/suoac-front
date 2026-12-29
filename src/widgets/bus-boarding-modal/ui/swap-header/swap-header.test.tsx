import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LUCIA, buildBoarding, toBusOccupancy } from "../../boarding-testing";

import { SwapHeader } from "./swap-header";

const swap = {
  passenger: LUCIA,
  origin: { busId: "bus-3", busNumber: 3, seatNumber: 14 },
  target: null,
  lostSeat: null,
};
const buses = [toBusOccupancy(buildBoarding(3, [LUCIA])), toBusOccupancy(buildBoarding(7, []))];

function renderHeader(props: Partial<Parameters<typeof SwapHeader>[0]> = {}) {
  const handlers = { onOpenBus: vi.fn(), onCancel: vi.fn(), onClose: vi.fn() };
  render(
    <SwapHeader
      swap={swap}
      date="2026-10-23T00:00:00.000Z"
      buses={buses}
      currentBusId="bus-3"
      isLocked={false}
      {...handlers}
      {...props}
    />,
  );

  return handlers;
}

describe("SwapHeader", () => {
  it("recebe o foco no título e oferece os ônibus com lugar", () => {
    const { onOpenBus } = renderHeader();

    expect(screen.getByRole("heading")).toHaveFocus();
    expect(screen.getByRole("group", { name: "Ônibus com lugar livre na sexta-feira" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ônibus 3 45 livres" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Ônibus 7 46 livres" }));
    expect(onOpenBus).toHaveBeenCalledWith("bus-7");
  });

  it("avisa quando o último lugar do dia acabou", () => {
    renderHeader({ buses: [] });

    expect(screen.getByText("Nenhum ônibus com lugar livre agora.")).toBeInTheDocument();
  });

  it("trava as saídas enquanto a troca é confirmada", () => {
    renderHeader({ isLocked: true });

    screen.getAllByRole("button").forEach((button) => expect(button).toBeDisabled());
  });
});
