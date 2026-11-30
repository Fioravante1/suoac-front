import { fireEvent, render, screen, within } from "@testing-library/react";
import { CalendarCheck, Trash2 } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

import { Modal } from "@/shared/ui/modal";
import { ModalNext } from "@/shared/ui/modal-next";

import { ActionMenu } from "./action-menu";

const ITEMS = [
  { id: "edit", label: "Editar", icon: <CalendarCheck size={16} />, onSelect: vi.fn() },
  { id: "archive", label: "Arquivar", icon: <CalendarCheck size={16} />, onSelect: vi.fn() },
  { id: "delete", label: "Excluir", icon: <Trash2 size={16} />, onSelect: vi.fn(), variant: "danger" as const },
];

function openMenu() {
  const trigger = screen.getByRole("button", { name: "Ações" });

  trigger.focus();
  fireEvent.click(trigger);

  return trigger;
}

function pressKey(key: string, init: KeyboardEventInit = {}) {
  return fireEvent.keyDown(document.activeElement ?? document.body, { key, ...init });
}

describe("ActionMenu", () => {
  it("renderiza gatilho icon-only com nome acessível", () => {
    render(
      <ActionMenu items={[{ id: "edit", label: "Editar", icon: <CalendarCheck size={16} />, onSelect: vi.fn() }]} />,
    );

    const trigger = screen.getByRole("button", { name: "Ações" });

    expect(trigger).toBeInTheDocument();
    expect(trigger).toHaveAttribute("data-tooltip", "Ações");
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
  });

  it("abre o menu e executa a ação selecionada", () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();

    render(
      <ActionMenu
        items={[
          { id: "edit", label: "Editar", icon: <CalendarCheck size={16} />, onSelect: onEdit },
          { id: "delete", label: "Excluir", icon: <Trash2 size={16} />, onSelect: onDelete, variant: "danger" },
        ]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Ações" }));

    const menu = screen.getByRole("menu");

    fireEvent.click(within(menu).getByRole("menuitem", { name: "Editar" }));

    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  describe("fora de um modal", () => {
    it("abre na camada base, sem a classe de elevação", () => {
      render(<ActionMenu items={ITEMS} />);

      openMenu();

      expect(screen.getByRole("menu").className).not.toMatch(/panelAboveModal/);
    });

    it("Esc fecha o menu e devolve o foco ao gatilho", () => {
      render(<ActionMenu items={ITEMS} />);
      const trigger = openMenu();

      pressKey("Escape");

      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    });

    it("as setas, Home e End andam pelos itens, dando a volta nas pontas", () => {
      render(<ActionMenu items={ITEMS} />);
      openMenu();

      pressKey("ArrowDown");
      expect(screen.getByRole("menuitem", { name: "Editar" })).toHaveFocus();

      pressKey("ArrowDown");
      expect(screen.getByRole("menuitem", { name: "Arquivar" })).toHaveFocus();

      pressKey("End");
      expect(screen.getByRole("menuitem", { name: "Excluir" })).toHaveFocus();

      pressKey("ArrowDown");
      expect(screen.getByRole("menuitem", { name: "Editar" })).toHaveFocus();

      pressKey("ArrowUp");
      expect(screen.getByRole("menuitem", { name: "Excluir" })).toHaveFocus();

      pressKey("Home");
      expect(screen.getByRole("menuitem", { name: "Editar" })).toHaveFocus();
    });

    it("pula o item desabilitado na navegação", () => {
      render(<ActionMenu items={[ITEMS[0]!, { ...ITEMS[1]!, disabled: true }, ITEMS[2]!]} />);
      openMenu();

      pressKey("ArrowDown");
      pressKey("ArrowDown");

      expect(screen.getByRole("menuitem", { name: "Excluir" })).toHaveFocus();
    });

    it("clicar fora fecha o menu", () => {
      render(
        <>
          <ActionMenu items={ITEMS} />
          <p>fora</p>
        </>,
      );
      openMenu();

      fireEvent.pointerDown(screen.getByText("fora"));

      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });

    it("escolher um item fecha o menu sem roubar o foco do que a ação abrir", () => {
      const onSelect = vi.fn(() => screen.getByRole("button", { name: "Confirmar" }).focus());
      render(
        <>
          <ActionMenu items={[{ ...ITEMS[0]!, onSelect }]} />
          <button type="button">Confirmar</button>
        </>,
      );
      openMenu();

      fireEvent.click(screen.getByRole("menuitem", { name: "Editar" }));

      expect(onSelect).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Confirmar" })).toHaveFocus();
    });
  });

  describe("dentro de um ModalNext", () => {
    function renderInModal(onClose = vi.fn(), onSelect = vi.fn()) {
      render(
        <ModalNext open onClose={onClose} title="Passageiro">
          <ActionMenu items={[{ ...ITEMS[0]!, onSelect }, ITEMS[1]!]} />
          <p>corpo do modal</p>
        </ModalNext>,
      );

      return { onClose, onSelect };
    }

    it("abre com a classe de elevação sobre o modal", () => {
      renderInModal();

      openMenu();

      expect(screen.getByRole("menu").className).toMatch(/panelAboveModal/);
    });

    it("os itens recebem clique", () => {
      const { onSelect } = renderInModal();
      openMenu();

      fireEvent.click(screen.getByRole("menuitem", { name: "Editar" }));

      expect(onSelect).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });

    it("Esc com o menu aberto fecha só o menu; o segundo Esc fecha o modal", () => {
      const { onClose } = renderInModal();
      const trigger = openMenu();

      pressKey("Escape");

      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
      expect(screen.getByRole("dialog", { name: "Passageiro" })).toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();
      expect(trigger).toHaveFocus();

      pressKey("Escape");

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("Tab e Shift+Tab ficam nos itens do menu, sem devolver o foco ao modal", () => {
      renderInModal();
      openMenu();
      const edit = screen.getByRole("menuitem", { name: "Editar" });
      const archive = screen.getByRole("menuitem", { name: "Arquivar" });

      pressKey("Tab");
      expect(edit).toHaveFocus();

      archive.focus();
      pressKey("Tab");
      expect(edit).toHaveFocus();

      pressKey("Tab", { shiftKey: true });
      expect(archive).toHaveFocus();
    });

    it("clicar no corpo do modal, fora do menu, fecha só o menu", () => {
      const { onClose } = renderInModal();
      openMenu();

      fireEvent.pointerDown(screen.getByText("corpo do modal"));

      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();
    });

    it("com o menu fechado, o Esc volta a ser do modal", () => {
      const { onClose } = renderInModal();

      pressKey("Escape");

      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe("dentro de um Modal legado", () => {
    it("Esc com o menu aberto fecha só o menu; o segundo Esc fecha o modal", () => {
      const onClose = vi.fn();
      render(
        <Modal open onClose={onClose} title="Evento">
          <ActionMenu items={ITEMS} />
        </Modal>,
      );
      openMenu();

      pressKey("Escape");

      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();

      pressKey("Escape");

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("abre com a classe de elevação sobre o modal", () => {
      render(
        <Modal open onClose={vi.fn()} title="Evento">
          <ActionMenu items={ITEMS} />
        </Modal>,
      );

      openMenu();

      expect(screen.getByRole("menu").className).toMatch(/panelAboveModal/);
    });
  });
});
