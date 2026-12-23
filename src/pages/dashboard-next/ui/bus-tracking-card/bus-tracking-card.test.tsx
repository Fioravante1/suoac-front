import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { BusTrackingCard } from "./bus-tracking-card";

it("anuncia o rastreamento como algo que ainda vem, sem ação", () => {
  render(<BusTrackingCard />);

  expect(screen.getByRole("region", { name: "Rastreamento dos ônibus" })).toHaveTextContent("Em breve");
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
