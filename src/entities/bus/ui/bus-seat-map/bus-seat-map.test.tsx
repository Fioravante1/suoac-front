import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BusSeatMap } from "./bus-seat-map";

const bus = { number: 7, capacity: 46, occupiedSeats: Array.from({ length: 45 }, (_, index) => index + 1) };

describe("BusSeatMap", () => {
  it.each(["vertical", "horizontal"] as const)("diz a ocupação em texto e desenha as poltronas (%s)", (orientation) => {
    render(<BusSeatMap bus={bus} orientation={orientation} />);
    const map = screen.getByRole("img", { name: "Ônibus 7: 45 de 46 poltronas ocupadas, 1 livre" });

    expect(map.querySelectorAll("[style*='--seat-row']")).toHaveLength(46);
    expect(map.querySelectorAll("[data-occupied]")).toHaveLength(45);
  });
});
