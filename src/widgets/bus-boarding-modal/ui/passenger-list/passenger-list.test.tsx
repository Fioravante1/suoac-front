import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LUCIA, buildPassenger } from "../../boarding-testing";

import { PassengerList } from "./passenger-list";

const passengers = [buildPassenger(2), LUCIA];

describe("PassengerList", () => {
  it("conta cada filtro, filtra e escolhe", () => {
    const onSelect = vi.fn();
    render(<PassengerList passengers={passengers} selectedId={null} onSelect={onSelect} />);
    expect(screen.getByRole("button", { name: "Todos 2" })).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByRole("button", { name: "Pagamento em aberto 1" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: /Lúcia Ferreira/ }));
    expect(onSelect).toHaveBeenCalledWith(LUCIA.eventPassengerId);
  });

  it("deixa a exportação como 'Em breve'", () => {
    render(<PassengerList passengers={passengers} selectedId={null} onSelect={vi.fn()} />);

    expect(screen.getByRole("button", { name: /Exportar/ })).toHaveAttribute("aria-disabled", "true");
  });
});
