"use client";

import { useState, type RefObject } from "react";
import { AlertCircle, Users } from "lucide-react";

import type { Congregation } from "@/entities/congregation";
import { Button } from "@/shared/ui/button";
import { ModalNext } from "@/shared/ui/modal-next";

import { EventCongregationsList } from "../event-congregations-list";

import styles from "./event-congregations-picker.module.css";

type EventCongregationsPickerProps = Readonly<{
  open: boolean;
  congregations: readonly Congregation[];
  selectedIds: readonly string[];
  enrolledByCongregation: Readonly<Record<string, number>>;
  eventTitle?: string;
  disabled?: boolean;
  onConfirm: (nextIds: string[]) => void;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
}>;

/**
 * Seletor de congregações para celular (sheet inferior) e tablet (modal central de 540px).
 *
 * Monta o conteúdo apenas enquanto aberto: qualquer rascunho de seleção é descartado ao cancelar,
 * tocar no fundo ou apertar Esc, e só altera o formulário quando o usuário confirma.
 */
export function EventCongregationsPicker({ open, ...props }: EventCongregationsPickerProps) {
  if (!open) return null;

  return <EventCongregationsPickerDialog {...props} />;
}

type EventCongregationsPickerDialogProps = Omit<EventCongregationsPickerProps, "open">;

function EventCongregationsPickerDialog({
  congregations,
  selectedIds,
  enrolledByCongregation,
  eventTitle,
  disabled = false,
  onConfirm,
  onClose,
  returnFocusRef,
}: EventCongregationsPickerDialogProps) {
  const [draftIds, setDraftIds] = useState<string[]>(() => [...selectedIds]);

  const draftCount = draftIds.length;
  const hasEmptyError = !disabled && draftCount === 0;
  const confirmLabel = draftCount === 0 ? "Confirmar" : `Confirmar ${draftCount}`;

  function handleConfirm() {
    if (disabled || draftCount === 0) return;

    onConfirm(draftIds);
    onClose();
  }

  return (
    <ModalNext
      open
      onClose={onClose}
      title="Congregações participantes"
      subtitle={eventTitle}
      icon={<Users size={20} strokeWidth={1.9} />}
      variant="sheet"
      returnFocusRef={returnFocusRef}
      footer={
        <div className={styles.footerActions}>
          <Button type="button" variant="ghost" onClick={onClose} className={styles.cancelButton}>
            {disabled ? "Fechar" : "Cancelar"}
          </Button>
          {!disabled && (
            <Button type="button" onClick={handleConfirm} className={styles.confirmButton}>
              {confirmLabel}
            </Button>
          )}
        </div>
      }
    >
      <div className={styles.body}>
        <EventCongregationsList
          congregations={congregations}
          selectedIds={draftIds}
          enrolledByCongregation={enrolledByCongregation}
          onChange={setDraftIds}
          layout="compact"
          disabled={disabled}
          hasError={hasEmptyError}
        />

        {hasEmptyError && (
          <p role="alert" className={styles.error}>
            <AlertCircle size={16} strokeWidth={2} aria-hidden="true" className={styles.errorIcon} />
            <span>Marque pelo menos uma congregação para confirmar.</span>
          </p>
        )}
      </div>
    </ModalNext>
  );
}
