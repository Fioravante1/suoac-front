import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Modal } from "./modal";

describe("Modal", () => {
  it("não renderiza nada fechado", () => {
    render(
      <Modal open={false} onClose={vi.fn()} title="Evento">
        conteúdo
      </Modal>,
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("Esc fecha o modal", () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="Evento">
        conteúdo
      </Modal>,
    );

    fireEvent.keyDown(document, { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("ignora um Esc que outra camada já tratou", () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="Evento">
        conteúdo
      </Modal>,
    );
    const event = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
    event.preventDefault();

    document.dispatchEvent(event);

    expect(onClose).not.toHaveBeenCalled();
  });

  it("solta a camada ao fechar: o Esc de outro modal volta a valer", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <Modal open onClose={vi.fn()} title="Primeiro">
        a
      </Modal>,
    );

    rerender(
      <Modal open={false} onClose={vi.fn()} title="Primeiro">
        a
      </Modal>,
    );
    rerender(
      <Modal open onClose={onClose} title="Segundo">
        b
      </Modal>,
    );
    fireEvent.keyDown(document, { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("trava a rolagem da página no <html> e a solta ao fechar", () => {
    const { rerender } = render(
      <Modal open onClose={vi.fn()} title="Evento">
        conteúdo
      </Modal>,
    );

    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.body.style.overflow).toBe("");

    rerender(
      <Modal open={false} onClose={vi.fn()} title="Evento">
        conteúdo
      </Modal>,
    );

    expect(document.documentElement.style.overflow).toBe("");
  });

  it("mantém a página travada enquanto o outro modal continua aberto", () => {
    function Harness({ firstOpen }: Readonly<{ firstOpen: boolean }>) {
      return (
        <>
          <Modal open={firstOpen} onClose={vi.fn()} title="Primeiro">
            a
          </Modal>
          <Modal open onClose={vi.fn()} title="Segundo">
            b
          </Modal>
        </>
      );
    }

    const { rerender, unmount } = render(<Harness firstOpen />);

    rerender(<Harness firstOpen={false} />);
    expect(document.documentElement.style.overflow).toBe("hidden");

    unmount();
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("não deixa a página travada quando dois modais fecham juntos", () => {
    function Harness({ open }: Readonly<{ open: boolean }>) {
      return (
        <Modal open={open} onClose={vi.fn()} title="Evento">
          <Modal open={open} onClose={vi.fn()} title="Confirmar exclusão">
            confirmação
          </Modal>
        </Modal>
      );
    }

    const { rerender } = render(<Harness open />);
    expect(document.documentElement.style.overflow).toBe("hidden");

    rerender(<Harness open={false} />);
    expect(document.documentElement.style.overflow).toBe("");
  });
});
