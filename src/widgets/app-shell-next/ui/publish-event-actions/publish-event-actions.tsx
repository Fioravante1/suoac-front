"use client";

import { usePublishEvent } from "@/features/event/publish-event";

import { useEventFormActions } from "../../model";

import styles from "./publish-event-actions.module.css";

/**
 * Ações de edição e publicação do hero desktop, com trava de envio compartilhada
 * com o card do rascunho e mensagem inline quando a publicação falha.
 */
export function PublishEventActions({ eventId }: Readonly<{ eventId: string }>) {
  const { publish, isPublishing, error } = usePublishEvent(eventId);
  const formActions = useEventFormActions();

  return (
    <div className={styles.root}>
      <div className={styles.actions}>
        <button type="button" className={styles.edit} onClick={() => formActions.openEdit()}>
          Editar evento
        </button>
        <button type="button" onClick={publish} disabled={isPublishing} aria-busy={isPublishing}>
          {isPublishing ? "Publicando…" : "Publicar e abrir inscrições"}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
