import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { buildBus } from "../../occupancy-testing";

import { BusStage } from "./bus-stage";

const BUSES = [buildBus(1, 46), buildBus(2, 45), buildBus(3, 40)];

describe("BusStage", () => {
  it("escreve a situação de cada ônibus, além do desenho", () => {
    render(<BusStage buses={BUSES} isDesktop onClearFilter={vi.fn()} />);

    expect(screen.getByText("Lotado")).toBeInTheDocument();
    expect(screen.getByText("1 livre")).toBeInTheDocument();
    expect(screen.getByText("6 livres")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Ônibus 1: 46 de 46/ })).toHaveAttribute("data-orientation", "vertical");
  });

  it("no desktop, abre os passageiros do ônibus, ou mostra Em breve sem a ação", () => {
    const onSelectBus = vi.fn();
    const { rerender } = render(<BusStage buses={BUSES} isDesktop onSelectBus={onSelectBus} onClearFilter={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Passageiros do ônibus 2" }));
    expect(onSelectBus).toHaveBeenCalledWith("bus-2");

    rerender(<BusStage buses={BUSES} isDesktop onClearFilter={vi.fn()} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getAllByText("Em breve")).toHaveLength(3);
  });

  it("ao voltar uma página, os ônibus entram pelo lado contrário", () => {
    const { rerender } = render(<BusStage buses={BUSES} isDesktop onClearFilter={vi.fn()} />);
    const stage = screen.getByRole("list", { name: "Ônibus do dia" });
    expect(stage).not.toHaveAttribute("data-back");

    rerender(<BusStage buses={BUSES} isDesktop isGoingBack onClearFilter={vi.fn()} />);
    expect(stage).toHaveAttribute("data-back");
  });

  it.each([true, false])("mostra a empresa de cada ônibus que a tem (desktop: %s)", (isDesktop) => {
    const buses = [{ ...BUSES[0], label: "Viação Cometa" }, BUSES[1]];
    render(<BusStage buses={buses} isDesktop={isDesktop} onClearFilter={vi.fn()} />);

    const [first, second] = screen.getAllByRole("listitem");
    expect(first).toHaveTextContent("Viação Cometa");
    expect(second).not.toHaveTextContent("Viação Cometa");
  });

  it("no celular, o cartão inteiro abre o ônibus", () => {
    const onSelectBus = vi.fn();
    render(<BusStage buses={BUSES} isDesktop={false} onSelectBus={onSelectBus} onClearFilter={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: /Ônibus 3.*40\/46/ }));

    expect(onSelectBus).toHaveBeenCalledWith("bus-3");
    expect(screen.getByRole("list", { name: "Ônibus do dia" })).not.toHaveAttribute("tabindex");
  });

  it("no celular sem ação, o carrossel recebe o foco para rolar pelo teclado", () => {
    render(<BusStage buses={BUSES} isDesktop={false} onClearFilter={vi.fn()} />);

    expect(screen.getByRole("list", { name: "Ônibus do dia" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("img", { name: /Ônibus 1:/ })).toHaveAttribute("data-orientation", "horizontal");
  });

  it("oferece voltar a todos quando o filtro não tem ônibus", () => {
    const onClearFilter = vi.fn();
    render(<BusStage buses={[]} isDesktop onClearFilter={onClearFilter} />);

    expect(screen.getByText("Nenhum ônibus neste filtro")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ver todos os ônibus" }));

    expect(onClearFilter).toHaveBeenCalledOnce();
  });
});
