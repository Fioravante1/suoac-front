import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { OccupancyErrorState } from "./occupancy-error-state";

it("avisa da falha e tenta de novo", () => {
  const onRetry = vi.fn();
  render(<OccupancyErrorState title="Não foi possível carregar a ocupação" onRetry={onRetry} />);

  expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar a ocupação");
  fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

  expect(onRetry).toHaveBeenCalledOnce();
});
