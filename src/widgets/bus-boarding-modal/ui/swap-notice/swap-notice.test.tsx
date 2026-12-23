import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SwapNotice } from "./swap-notice";

describe("SwapNotice", () => {
  it("diz qual poltrona se perdeu e que nada mudou", () => {
    render(
      <SwapNotice
        passengerName="Lúcia Ferreira"
        seatNumber={14}
        lostSeat={{ busId: "bus-3", busNumber: 3, seatNumber: 19 }}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("A poltrona 19 acabou de ser ocupada");
    expect(screen.getByRole("alert")).toHaveTextContent("Lúcia Ferreira continua na poltrona 14.");
  });
});
