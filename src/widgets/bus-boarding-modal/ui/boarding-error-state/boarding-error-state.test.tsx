import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { BoardingErrorState } from "./boarding-error-state";

describe("BoardingErrorState", () => {
  it("oferece tentar de novo e voltar", () => {
    const onRetry = vi.fn();
    const onClose = vi.fn();
    render(<BoardingErrorState onRetry={onRetry} onClose={onClose} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar este ônibus");
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    fireEvent.click(screen.getByRole("button", { name: "Voltar ao painel" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
