"use client";

import { type ReactNode, useEffect, useCallback, useRef } from "react";

import { LayerDepthProvider, lockDocumentScroll, registerLayer, useLayerDepth, type Layer } from "@/shared/lib";

import styles from "./modal.module.css";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function Modal({ open, onClose, title, children, footer }: ModalProps) {
  const depth = useLayerDepth();
  const layerRef = useRef<Layer | null>(null);

  // Efeito proprio, e nao junto do teclado abaixo: aquele roda de novo a cada `onClose` novo, e
  // registrar a camada outra vez a poria no fim da pilha, trocando a ordem entre camadas empatadas.
  useEffect(() => {
    if (!open) return;

    const layer = registerLayer(depth);
    layerRef.current = layer;

    return () => {
      layerRef.current = null;
      layer.release();
    };
  }, [open, depth]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Um menu aberto aqui dentro e a camada de cima: o `Esc` e dele, e so o segundo fecha o modal.
      if (event.key !== "Escape" || event.defaultPrevented || layerRef.current?.isTopmost() === false) return;

      onClose();
    },
    [onClose],
  );

  // A trava vai no `<html>`, que e quem rola a pagina, e conta quantos a pediram (SUC-117). Efeito
  // proprio pelo mesmo motivo da camada: junto do teclado, cada `onClose` novo soltaria e travaria de novo.
  useEffect(() => {
    if (!open) return;

    return lockDocumentScroll();
  }, [open]);

  useEffect(() => {
    if (!open) return;

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, handleKeyDown]);

  if (!open) {
    return null;
  }

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <h2 id="modal-title" className={styles.title}>
            {title}
          </h2>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label="Fechar">
            ✕
          </button>
        </div>
        <LayerDepthProvider>
          <div className={styles.body}>{children}</div>
          {footer && <div className={styles.footer}>{footer}</div>}
        </LayerDepthProvider>
      </div>
    </div>
  );
}
