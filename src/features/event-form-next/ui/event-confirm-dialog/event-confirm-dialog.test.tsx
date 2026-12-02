import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EventConfirmDialog } from "./event-confirm-dialog";

function renderDialog(props: Partial<React.ComponentProps<typeof EventConfirmDialog>> = {}) {
  const onConfirm = vi.fn();
  const onClose = vi.fn();

  render(
    <EventConfirmDialog
      open
      title="Cancelar evento?"
      confirmLabel="Cancelar evento"
      onConfirm={onConfirm}
      onClose={onClose}
      {...props}
    >
      <p>Todos os dias serão cancelados.</p>
    </EventConfirmDialog>,
  );

  return { onConfirm, onClose };
}

describe("EventConfirmDialog", () => {
  it("mostra o título, a consequência e as duas ações", () => {
    renderDialog();

    expect(screen.getByRole("dialog", { name: "Cancelar evento?" })).toBeInTheDocument();
    expect(screen.getByText("Todos os dias serão cancelados.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Voltar" })).toBeInTheDocument();
  });

  it("confirma e volta pelos botões", () => {
    const { onConfirm, onClose } = renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Cancelar evento" }));
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("não fecha enquanto a ação está em andamento e mostra o rótulo de espera", () => {
    const { onClose } = renderDialog({ isPending: true, pendingLabel: "Cancelando…" });

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /Cancelando…/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Voltar" })).toBeDisabled();
  });

  it("mostra a recusa da API no diálogo", () => {
    renderDialog({ error: "Sem permissão." });

    expect(screen.getByRole("alert")).toHaveTextContent("Sem permissão.");
  });

  it("não renderiza fechado", () => {
    renderDialog({ open: false });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
