import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EventRiskZone } from "./event-risk-zone";

describe("EventRiskZone", () => {
  it("oferece excluir o rascunho", () => {
    const onAct = vi.fn();
    render(<EventRiskZone kind="delete" onAct={onAct} />);

    fireEvent.click(screen.getByRole("button", { name: "Excluir rascunho" }));

    expect(onAct).toHaveBeenCalledTimes(1);
  });

  it("oferece cancelar o evento e explica a consequência", () => {
    render(<EventRiskZone kind="cancel" onAct={vi.fn()} />);

    expect(screen.getByRole("region", { name: "Zona de risco" })).toBeInTheDocument();
    expect(screen.getByText(/Cancela todos os dias e encerra as inscrições/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancelar evento" })).toBeEnabled();
  });

  it("trava a ação quando desabilitada", () => {
    render(<EventRiskZone kind="cancel" onAct={vi.fn()} disabled />);

    expect(screen.getByRole("button", { name: "Cancelar evento" })).toBeDisabled();
  });
});
