import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LUCIA, buildBoarding, buildDay, toBusOccupancy } from "../../boarding-testing";

import { BoardingHeader } from "./boarding-header";

const buses = [7, 3, 5].map((number) => toBusOccupancy(buildBoarding(number, number === 5 ? [LUCIA] : [])));
const day = buildDay(buses);

describe("BoardingHeader", () => {
  it("anda pela ordem do número, e não pela da resposta", () => {
    const onOpenBus = vi.fn();
    render(<BoardingHeader day={day} bus={buses[2]} openPayments={1} onClose={vi.fn()} onOpenBus={onOpenBus} />);

    fireEvent.click(screen.getByRole("button", { name: "Ônibus anterior, ônibus 3" }));
    fireEvent.click(screen.getByRole("button", { name: "Próximo ônibus, ônibus 7" }));

    expect(onOpenBus.mock.calls).toEqual([["bus-3"], ["bus-7"]]);
  });

  it("diz que o Esc fecha a tela", () => {
    render(<BoardingHeader day={day} bus={buses[2]} openPayments={1} onClose={vi.fn()} onOpenBus={vi.fn()} />);

    expect(screen.getByText("Esc para fechar")).toBeInTheDocument();
  });

  it("mostra a empresa ao lado do título, quando informada", () => {
    const bus = { ...buses[2], label: "Viação Cometa" };
    render(<BoardingHeader day={day} bus={bus} openPayments={1} onClose={vi.fn()} onOpenBus={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Ônibus 5" })).toBeInTheDocument();
    expect(screen.getByText("Viação Cometa")).toBeInTheDocument();
  });

  it("mostra os números do ônibus, e um traço enquanto os pagamentos não chegam", () => {
    render(<BoardingHeader day={day} bus={buses[2]} openPayments={null} onClose={vi.fn()} onOpenBus={vi.fn()} />);

    expect(screen.getAllByRole("definition").map((item) => item.textContent)).toEqual(["1/46", "45", "–"]);
  });
});
