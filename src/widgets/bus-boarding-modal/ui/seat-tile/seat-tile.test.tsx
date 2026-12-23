import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SeatTile } from "./seat-tile";

describe("SeatTile", () => {
  it.each(["PAID", "target"] as const)("mostra o número no tom %s", (tone) => {
    const { container } = render(<SeatTile seatNumber={14} tone={tone} />);

    expect(container.firstChild).toHaveTextContent("Poltr.14");
    expect(container.firstChild).toHaveAttribute("data-tone", tone);
  });
});
