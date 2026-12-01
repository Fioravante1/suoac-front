"use client";

import type { ReactNode } from "react";

import { Button } from "@/shared/ui/button";
import { ModalNext } from "@/shared/ui/modal-next";
import { Spinner } from "@/shared/ui/spinner";

import styles from "./event-confirm-dialog.module.css";

type EventConfirmDialogProps = Readonly<{
  open: boolean;
  title: string;
  /** O que a ação faz e o que se perde, escrito para a pessoa decidir. */
  children: ReactNode;
  confirmLabel: string;
  pendingLabel?: string;
  cancelLabel?: string;
  variant?: "primary" | "destructive";
  isPending?: boolean;
  /** Recusa da API, mostrada no próprio diálogo para a pessoa tentar de novo ou desistir. */
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}>;

/**
 * Confirmação em sheet (celular) e modal de 460px (desktop), no padrão do `ModalNext`. Vive dentro
 * do formulário de evento para ficar na pilha de camadas acima dele: `Esc` fecha só esta.
 */
export function EventConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  pendingLabel,
  cancelLabel = "Voltar",
  variant = "destructive",
  isPending = false,
  error,
  onConfirm,
  onClose,
}: EventConfirmDialogProps) {
  function handleClose() {
    if (isPending) return;

    onClose();
  }

  return (
    <ModalNext
      open={open}
      onClose={handleClose}
      title={title}
      variant="sheet"
      className={styles.modal}
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={isPending}>
            {cancelLabel}
          </Button>
          <Button variant={variant} onClick={onConfirm} disabled={isPending} aria-busy={isPending}>
            {isPending && <Spinner size="small" />}
            {isPending ? (pendingLabel ?? confirmLabel) : confirmLabel}
          </Button>
        </>
      }
    >
      <div className={styles.content}>
        <div className={styles.message}>{children}</div>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </div>
    </ModalNext>
  );
}
