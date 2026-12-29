import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { OccupancySkeleton } from "./occupancy-skeleton";

it("anuncia que a ocupação está carregando", () => {
  render(<OccupancySkeleton />);

  expect(screen.getByRole("status", { name: "Carregando a ocupação dos ônibus" })).toBeInTheDocument();
});
