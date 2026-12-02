"use client";

import { createContext, useContext, type RefObject } from "react";

/** Para onde o foco volta ao fechar o formulário, quando quem o abriu não fica na tela (item de menu, sheet). */
export type ReturnFocusRef = RefObject<HTMLElement | null>;

export interface EventFormActions {
  /** Abre o formulário de evento em branco (criar). */
  openCreate: (returnFocusRef?: ReturnFocusRef) => void;
  /** Abre o formulário do evento selecionado no shell (editar); sem evento selecionado, não faz nada. */
  openEdit: (returnFocusRef?: ReturnFocusRef) => void;
}

export const EventFormActionsContext = createContext<EventFormActions | null>(null);

const MISSING_HOST = "useEventFormActions precisa do EventFormHost, que o shell novo monta.";

/**
 * Como a faixa, o seletor e os estados do painel abrem o formulário de evento. Quem monta o
 * formulário é o `EventFormHost` do shell; fora dele, o botão não teria onde abrir, e o erro
 * aparece no desenvolvimento em vez de um clique que não faz nada.
 */
export function useEventFormActions(): EventFormActions {
  const actions = useContext(EventFormActionsContext);

  if (!actions) throw new Error(MISSING_HOST);

  return actions;
}
