import type { ComponentProps } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { FRIDAY, SATURDAY, buildBus, buildDay } from "../../occupancy-testing";

import { DaySummary } from "./day-summary";

function renderSummary(props: Partial<ComponentProps<typeof DaySummary>> = {}) {
  const onShowWithoutSeat = vi.fn();
  const onAddBus = vi.fn();
  render(
    <DaySummary
      day={FRIDAY}
      isDesktop
      canAddBus
      onAddBus={onAddBus}
      onShowWithoutSeat={onShowWithoutSeat}
      {...props}
    />,
  );

  return { onShowWithoutSeat, onAddBus };
}

describe("DaySummary", () => {
  it("mostra os números, a barra e os horários do dia no desktop", () => {
    renderSummary();

    expect(screen.getByText("Sexta-feira, 23/10")).toBeInTheDocument();
    expect(screen.getByText("lugares livres")).toBeInTheDocument();
    expect(screen.getByText("234 de 276 ocupados · 84%")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Ocupação do dia" })).toHaveAttribute("aria-valuenow", "84");
    expect(screen.getByText("Saída 06:00 · retorno 18:00")).toBeInTheDocument();
  });

  it("avisa dos 80% sem oferecer ônibus, e dos 95% oferecendo", () => {
    renderSummary();
    expect(screen.getByText("Passou do alerta de 80% da capacidade")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();

    const { onAddBus } = renderSummary({ day: buildDay({ buses: [buildBus(1, 45)] }) });
    expect(screen.getByText("Acima de 95% da capacidade")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Adicionar ônibus" }));
    expect(onAddBus).toHaveBeenCalledOnce();
  });

  it("com gente sem poltrona, leva à lista e ao cadastro de ônibus", () => {
    const { onShowWithoutSeat, onAddBus } = renderSummary({ day: SATURDAY });

    expect(screen.getByText("passageiros sem poltrona")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ver passageiros" }));
    fireEvent.click(screen.getByRole("button", { name: "Adicionar ônibus" }));

    expect(onShowWithoutSeat).toHaveBeenCalledOnce();
    expect(onAddBus).toHaveBeenCalledOnce();
  });

  it("sem permissão para adicionar, mantém só a lista", () => {
    renderSummary({ day: SATURDAY, canAddBus: false });

    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("no celular, resume os ocupados e os ônibus, sem horários nem aviso de percentual", () => {
    renderSummary({ isDesktop: false });

    expect(screen.getByText("234 de 276")).toBeInTheDocument();
    expect(screen.getByText("6 ônibus")).toBeInTheDocument();
    expect(screen.queryByText(/Saída/)).not.toBeInTheDocument();
    expect(screen.queryByText(/alerta de 80%/)).not.toBeInTheDocument();
  });
});
