"use client";

import type { RefObject } from "react";

import { ChangePasswordDialog } from "../change-password-dialog";

type ChangePasswordModalProps = Readonly<{
  open: boolean;
  onClose: () => void;
  /** Para onde o foco volta ao fechar: quem abriu pode ter sumido, como um item do menu da conta. */
  returnFocusRef?: RefObject<HTMLElement | null>;
}>;

/**
 * Alterar senha de dentro do painel (menu da conta no desktop, tela Mais no celular e no tablet):
 * a troca voluntaria, com `Esqueceu a senha atual?` levando a redefinicao por e-mail.
 *
 * O estado vive so enquanto o modal esta aberto: ao fechar, o conteudo e desmontado e nenhuma senha
 * sobra para a proxima abertura. A troca obrigatoria do primeiro acesso e outra coisa, em
 * `/change-password`.
 */
export function ChangePasswordModal({ open, onClose, returnFocusRef }: ChangePasswordModalProps) {
  if (!open) return null;

  return <ChangePasswordDialog onClose={onClose} returnFocusRef={returnFocusRef} />;
}
