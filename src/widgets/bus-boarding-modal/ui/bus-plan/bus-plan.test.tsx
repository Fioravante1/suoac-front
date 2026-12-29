import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LUCIA, buildBoarding, buildFullBus, buildPassenger } from "../../boarding-testing";
import { buildBoardingSeats } from "../../model";

import { BusPlan } from "./bus-plan";

const seats = buildBoardingSeats(buildFullBus(1), null, null);
const getSeat = (number: number) => screen.getByRole("button", { name: new RegExp(`^Poltrona ${number},`) });

describe("BusPlan", () => {
  afterEach(() => vi.restoreAllMocks());

  it("é uma parada só do Tab, e as setas levam o foco", () => {
    render(<BusPlan label="Planta" seats={seats} onSelect={vi.fn()} />);
    expect(screen.getAllByRole("button").filter((seat) => seat.tabIndex === 0)).toEqual([getSeat(1)]);

    getSeat(1).focus();
    fireEvent.keyDown(getSeat(1), { key: "ArrowDown" });

    expect(getSeat(5)).toHaveFocus();
    expect(getSeat(5)).toHaveAttribute("tabindex", "0");
    expect(getSeat(1)).toHaveAttribute("tabindex", "-1");
  });

  it("com a planta deitada, a seta para a direita vai à fileira seguinte", () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(900);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(230);
    render(<BusPlan label="Planta" seats={seats} onSelect={vi.fn()} />);

    fireEvent.keyDown(getSeat(1), { key: "ArrowRight" });

    expect(getSeat(5)).toHaveFocus();
  });

  it("o Tab entra pela poltrona escolhida", () => {
    const boarding = buildBoarding(3, [LUCIA, buildPassenger(2)]);
    render(
      <BusPlan label="Planta" seats={buildBoardingSeats(boarding, LUCIA.eventPassengerId, null)} onSelect={vi.fn()} />,
    );

    expect(getSeat(14)).toHaveAttribute("tabindex", "0");
    expect(getSeat(6)).toBeDisabled();
  });

  it("a dica da poltrona diz quem está nela, e a livre também tem a sua", () => {
    const boarding = buildBoarding(3, [LUCIA]);
    render(<BusPlan label="Planta" seats={buildBoardingSeats(boarding, null, null)} onSelect={vi.fn()} />);

    expect(getSeat(14)).toHaveAttribute("title", "Poltrona 14, Lúcia Ferreira, Parcial");
    expect(getSeat(6)).toHaveAttribute("title", "Poltrona 6, livre");
  });

  it("mostra o banheiro só quando sobra o lugar dele no fundo", () => {
    const { rerender } = render(<BusPlan label="Planta" seats={seats} onSelect={vi.fn()} />);
    expect(screen.getByText("Banheiro")).toBeInTheDocument();

    rerender(<BusPlan label="Planta" seats={seats.slice(0, 44)} onSelect={vi.fn()} />);
    expect(screen.queryByText("Banheiro")).not.toBeInTheDocument();
  });

  // O fim da entrada (`onAnimationEnd`) não é testável aqui: o jsdom não expõe `animation` no estilo.
  it("chega dirigindo ao abrir", () => {
    render(<BusPlan label="Planta" seats={seats} onSelect={vi.fn()} />);

    expect(screen.getByRole("group", { name: "Planta" }).parentElement).toHaveAttribute("data-arriving");
  });

  it("com alguém já escolhido, aparece parado", () => {
    const boarding = buildBoarding(3, [LUCIA]);
    render(
      <BusPlan label="Planta" seats={buildBoardingSeats(boarding, LUCIA.eventPassengerId, null)} onSelect={vi.fn()} />,
    );

    expect(screen.getByRole("group", { name: "Planta" }).parentElement).not.toHaveAttribute("data-arriving");
  });

  it("travada, não escolhe", () => {
    const onSelect = vi.fn();
    const { rerender } = render(<BusPlan label="Planta" seats={seats} isLocked onSelect={onSelect} />);
    fireEvent.click(getSeat(1));
    expect(onSelect).not.toHaveBeenCalled();

    rerender(<BusPlan label="Planta" seats={seats} onSelect={onSelect} />);
    fireEvent.click(getSeat(1));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ number: 1 }));
  });
});
