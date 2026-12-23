import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BoardingSkeleton } from "./boarding-skeleton";

describe("BoardingSkeleton", () => {
  it("anuncia o carregamento", () => {
    render(<BoardingSkeleton />);

    expect(screen.getByRole("status", { name: "Carregando os passageiros do ônibus" })).toBeInTheDocument();
  });
});
