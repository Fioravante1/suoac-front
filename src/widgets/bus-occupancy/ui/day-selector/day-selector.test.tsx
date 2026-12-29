import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { FRIDAY, SATURDAY, SUNDAY, buildDay } from "../../occupancy-testing";

import { DaySelector } from "./day-selector";

const DAYS = [FRIDAY, SATURDAY, SUNDAY];

describe("DaySelector", () => {
  it("mostra cartões com data, percentual e situação no desktop", () => {
    render(<DaySelector days={DAYS} selectedDayId="friday" isDesktop onSelect={vi.fn()} />);

    expect(screen.getByRole("button", { name: /Sexta-feira.*23\/10.*84%.*42 livres/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: /Sábado.*12 sem poltrona/ })).toHaveAttribute("aria-pressed", "false");
  });

  it("encurta o nome com mais de três dias", () => {
    const days = [...DAYS, buildDay({ id: "monday", date: "2026-10-26T00:00:00.000Z" })];
    render(<DaySelector days={days} selectedDayId="friday" isDesktop onSelect={vi.fn()} />);

    expect(screen.getByText("Sexta")).toBeInTheDocument();
    expect(screen.getByText("Segunda")).toBeInTheDocument();
  });

  it("mostra a sigla e a situação no celular, e avisa o dia escolhido", () => {
    const onSelect = vi.fn();
    render(<DaySelector days={DAYS} selectedDayId="friday" isDesktop={false} onSelect={onSelect} />);

    fireEvent.click(screen.getByRole("button", { name: /Dom.*sem ônibus/ }));

    expect(onSelect).toHaveBeenCalledWith("sunday");
  });
});
