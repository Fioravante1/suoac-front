"use client";

import type { RefObject } from "react";

import type { Event } from "@/entities/event";

import { EventFormContent } from "../event-form-content";

type EventFormModalProps = Readonly<{
  open: boolean;
  /** O evento a editar; `null` abre o formulário de criação. */
  event: Event | null;
  onClose: () => void;
  /** O evento foi criado ou alterado: quem abriu o seleciona no shell. */
  onSaved?: (event: Event) => void;
  /** Para onde o foco volta ao fechar, quando quem abriu (item de menu, sheet) não está mais na tela. */
  returnFocusRef?: RefObject<HTMLElement | null>;
}>;

/**
 * O formulário de evento do shell novo (`#criar-evento` e `#editar-evento` do `v3`): modal de
 * 1040px no desktop, com o formulário à esquerda e a prévia navy com o checklist à direita; no
 * tablet e no celular, a prévia desce para baixo do formulário e as ações ficam numa barra fixa
 * no pé. Sem evento, cria; com evento, edita.
 *
 * O conteúdo só existe com o modal aberto: fechar descarta o estado, e abrir de novo começa
 * limpo. Fechar com alterações não salvas pede confirmação.
 */
export function EventFormModal({ open, event, onClose, onSaved, returnFocusRef }: EventFormModalProps) {
  if (!open) return null;

  return (
    <EventFormContent
      event={event}
      onClose={onClose}
      onSaved={onSaved ?? (() => undefined)}
      returnFocusRef={returnFocusRef}
    />
  );
}
