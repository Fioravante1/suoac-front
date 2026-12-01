"use client";

import type { RefObject } from "react";
import { CalendarX, PenLine, Plus } from "lucide-react";

import { EventStatusDot } from "@/entities/event";
import { ModalNext } from "@/shared/ui/modal-next";
import { Skeleton } from "@/shared/ui/skeleton";

import { useEventSwitcher } from "../../model";
import type { EventSwitcherAction } from "../event-switcher-menu";

import styles from "./event-switcher-sheet.module.css";

const LOADING_ROWS = [1, 2, 3];

type EventSwitcherSheetProps = Readonly<{
  open: boolean;
  onClose: () => void;
  /** Abre o formulário de criação; sem ele, "Criar novo evento" não aparece. */
  onCreateEvent?: EventSwitcherAction;
  /** Abre o formulário de edição do evento atual; sem ele, "Editar evento atual" não aparece. */
  onEditEvent?: EventSwitcherAction;
  /**
   * Para onde o foco volta ao fechar: o botão do topo que abriu a sheet. Vale também para a camada
   * que a sheet abre (o formulário de evento), que recebe o mesmo gatilho nas ações.
   */
  returnFocusRef?: RefObject<HTMLElement | null>;
}>;

/**
 * Seletor de evento do celular e do tablet (`SUOAC Dashboard Mobile.dc.html`): os eventos
 * do circuito numa sheet, que no tablet vira modal central de 540px. Quem desenha o nome
 * do evento no topo e abre a sheet é a navegação do painel (SUC-110).
 */
export function EventSwitcherSheet({
  open,
  onClose,
  onCreateEvent,
  onEditEvent,
  returnFocusRef,
}: EventSwitcherSheetProps) {
  const switcher = useEventSwitcher({ isOpen: open });

  const { events, isLoadingEvents, isEventsError } = switcher;
  const canCreate = switcher.canCreateEvent && Boolean(onCreateEvent);
  const canEdit = switcher.canEditEvent && Boolean(onEditEvent);
  const hasListContent = !isLoadingEvents && !isEventsError;
  const hasEvents = hasListContent && events.length > 0;
  const hasNoEvents = hasListContent && events.length === 0;

  function handleAction(action: EventSwitcherAction | undefined) {
    onClose();
    action?.(returnFocusRef);
  }

  function handleSelect(eventId: string) {
    onClose();
    switcher.selectEvent(eventId);
  }

  return (
    <ModalNext open={open} onClose={onClose} title="Eventos do circuito" returnFocusRef={returnFocusRef}>
      {isLoadingEvents && (
        <div className={styles.loading} role="status" aria-label="Carregando eventos" aria-live="polite">
          {LOADING_ROWS.map((row) => (
            <Skeleton key={row} className={styles.loadingRow} />
          ))}
        </div>
      )}

      {isEventsError && (
        <div className={styles.feedback}>
          <p className={styles.feedbackText} role="alert">
            Não foi possível carregar os eventos. Verifique sua conexão e tente de novo.
          </p>
          <button type="button" className={styles.retry} onClick={switcher.retryEvents}>
            Tentar de novo
          </button>
        </div>
      )}

      {hasNoEvents && (
        <div className={styles.empty}>
          <CalendarX className={styles.emptyIcon} size={24} aria-hidden="true" />
          <p className={styles.emptyTitle}>Nenhum evento no circuito ainda.</p>
          <p className={styles.feedbackText}>
            {canCreate
              ? "Crie o primeiro evento para começar as inscrições."
              : "Quando o circuito criar um evento, ele aparece aqui."}
          </p>
        </div>
      )}

      {hasEvents && (
        <ul className={styles.events}>
          {events.map((event) => (
            <li key={event.id}>
              <button
                type="button"
                className={styles.event}
                aria-current={event.isSelected ? "true" : undefined}
                onClick={() => handleSelect(event.id)}
              >
                <EventStatusDot variant={event.statusVariant} />
                <span className={styles.eventText}>
                  <span className={styles.eventTitle}>{event.title}</span>
                  <span className={styles.eventMeta}>{event.meta}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {canCreate && (
        <button type="button" className={styles.create} onClick={() => handleAction(onCreateEvent)}>
          <Plus size={16} aria-hidden="true" />
          Criar novo evento
        </button>
      )}

      {canEdit && (
        <button type="button" className={styles.create} onClick={() => handleAction(onEditEvent)}>
          <PenLine size={16} aria-hidden="true" />
          Editar evento atual
        </button>
      )}
    </ModalNext>
  );
}
