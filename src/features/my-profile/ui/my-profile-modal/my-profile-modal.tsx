"use client";

import type { RefObject } from "react";

import { MyProfileDialog } from "../my-profile-dialog";

type MyProfileModalProps = Readonly<{
  open: boolean;
  onClose: () => void;
  /** Para onde o foco volta ao fechar: no desktop o item do menu da conta some junto com o popover. */
  returnFocusRef?: RefObject<HTMLElement | null>;
}>;

/**
 * Modal Meu perfil (SUC-96 / SUC-124), aberto pelo menu da conta no desktop e pelo grupo Conta
 * da tela Mais no celular e no tablet.
 *
 * O conteúdo monta apenas enquanto o modal está aberto: cancelar ou fechar descarta o rascunho.
 */
export function MyProfileModal({ open, onClose, returnFocusRef }: MyProfileModalProps) {
  if (!open) return null;

  return <MyProfileDialog onClose={onClose} returnFocusRef={returnFocusRef} />;
}
