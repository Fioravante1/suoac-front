import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../my-profile-dialog", () => ({
  MyProfileDialog: ({ onClose }: { onClose: () => void }) => (
    <div role="dialog" aria-label="Meu perfil">
      <button type="button" onClick={onClose}>
        Fechar
      </button>
    </div>
  ),
}));

import { MyProfileModal } from "./my-profile-modal";

describe("MyProfileModal", () => {
  it("não monta o diálogo enquanto está fechado", () => {
    const { container } = render(<MyProfileModal open={false} onClose={vi.fn()} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("monta o diálogo ao abrir e propaga o fechamento", () => {
    const onClose = vi.fn();

    render(<MyProfileModal open onClose={onClose} />);

    expect(screen.getByRole("dialog", { name: "Meu perfil" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
