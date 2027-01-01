"use client";

import { useMemo, useState, type ReactNode } from "react";

import type { Event } from "@/entities/event";
import { EventFormModal } from "@/features/event-form-next";
import { useSelectedEvent } from "@/features/select-event";
import { redirectOnAuthError } from "@/shared/auth";
import { useToast } from "@/shared/ui/toast";

import { EventFormActionsContext, type EventFormActions, type ReturnFocusRef } from "../../model";

type OpenForm = { mode: "create" | "edit"; returnFocusRef?: ReturnFocusRef };

/**
 * Monta o formulário de evento do shell novo (SUC-112) e entrega a quem precisa abri-lo — a faixa,
 * o seletor e os estados do painel — as ações `openCreate` e `openEdit`. O formulário edita o
 * evento selecionado e, ao criar, seleciona o evento novo para o painel já mostrá-lo.
 *
 * Fica no widget, e não numa feature, porque `select-event` e `event-form-next` não se importam:
 * a composição sobe para a camada de cima.
 */
export function EventFormHost({ children }: Readonly<{ children: ReactNode }>) {
  const selection = useSelectedEvent();
  const toast = useToast();
  const [openForm, setOpenForm] = useState<OpenForm | null>(null);
  const selectedEvent = selection?.event ?? null;
  const hasSelectedEvent = selectedEvent !== null;

  const actions = useMemo<EventFormActions>(
    () => ({
      openCreate: (returnFocusRef) => setOpenForm({ mode: "create", returnFocusRef }),
      // Sem evento selecionado não há o que editar: ignorar evita deixar o formulário "armado" para
      // abrir sozinho quando um evento for selecionado depois.
      openEdit: (returnFocusRef) => {
        if (!hasSelectedEvent) return;

        setOpenForm({ mode: "edit", returnFocusRef });
      },
    }),
    [hasSelectedEvent],
  );

  function handleSaved(saved: Event) {
    if (!selection || saved.id === selectedEvent?.id) return;

    void selection.selectEvent(saved.id).then((result) => {
      if (result.success || redirectOnAuthError(result)) return;

      toast.error(result.error);
    });
  }

  const isEditing = openForm?.mode === "edit" && selectedEvent !== null;
  const isCreating = openForm?.mode === "create";

  return (
    <EventFormActionsContext value={actions}>
      {children}
      <EventFormModal
        key={isEditing ? selectedEvent.id : "new"}
        open={isEditing || isCreating}
        event={isEditing ? selectedEvent : null}
        returnFocusRef={openForm?.returnFocusRef}
        onClose={() => setOpenForm(null)}
        onSaved={handleSaved}
      />
    </EventFormActionsContext>
  );
}
