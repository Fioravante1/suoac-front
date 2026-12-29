"use client";

import type { RefObject } from "react";

import { useAuthPermissions } from "@/shared/auth";

import { AddBusesDialog } from "../add-buses-dialog";

type AddBusesModalProps = Readonly<{
  eventId: string;
  open: boolean;
  onClose: () => void;
  /** O dia que já abre marcado: o que está sem ônibus ou perto de lotar. */
  initialDayId?: string;
  /** Para onde o foco volta ao fechar, quando o botão que abriu some depois de salvar. */
  returnFocusRef?: RefObject<HTMLElement | null>;
}>;

/**
 * Modal "Adicionar ônibus" (`SUOAC Dashboard v3.dc.html`, estado `abOpen`), para a Visão geral, o
 * checklist do rascunho e a aba Ônibus. Só os papéis do circuito cadastram ônibus.
 *
 * O conteúdo monta apenas enquanto o modal está aberto: fechar descarta o que foi preenchido.
 */
export function AddBusesModal({ open, ...dialogProps }: AddBusesModalProps) {
  const { isCircuitUser } = useAuthPermissions();

  if (!open || !isCircuitUser) return null;

  return <AddBusesDialog {...dialogProps} />;
}
