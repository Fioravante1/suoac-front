"use client";

import { Check, Users } from "lucide-react";

import { VisuallyHidden } from "@/shared/ui/visually-hidden";

import type { EventFormPreview } from "../../model";

import styles from "./event-preview-panel.module.css";

const EMPTY_VALUE = "—";

type EventPreviewPanelProps = Readonly<{ preview: EventFormPreview }>;

/**
 * O painel navy do formulário: a prévia de como as congregações vão ver o evento e o checklist
 * "Pronto para publicar". No desktop é a coluna da direita; no celular e no tablet, a seção
 * abaixo do formulário. Apenas o que depende de ônibus permanece como "Em breve", sem valor.
 */
export function EventPreviewPanel({ preview }: EventPreviewPanelProps) {
  const hasTitle = preview.title.length > 0;

  return (
    <aside className={styles.root} aria-label="Prévia do evento">
      <span className={styles.overline}>Como as congregações vão ver</span>

      <div className={styles.identity}>
        <span className={styles.title} data-empty={!hasTitle || undefined}>
          {hasTitle ? preview.title : "Nome do evento"}
        </span>
        {preview.venue && <span className={styles.venue}>{preview.venue}</span>}
      </div>

      {preview.dayTiles.length > 0 && (
        <ul className={styles.tiles} aria-label="Dias do evento">
          {preview.dayTiles.map((tile) => (
            <li key={tile.key} className={styles.tile}>
              <span className={styles.weekday}>{tile.weekday}</span>
              <span className={styles.day}>{tile.day}</span>
            </li>
          ))}
        </ul>
      )}

      <div className={styles.audience}>
        <span className={styles.audienceIcon} aria-hidden="true">
          <Users size={16} strokeWidth={1.8} />
        </span>
        <span>{preview.audienceLabel}</span>
      </div>

      <dl className={styles.summary}>
        <div>
          <dt>Dias</dt>
          <dd>{preview.dayCount}</dd>
        </div>
        <div>
          <dt>Valor por pessoa</dt>
          <dd>{preview.pricePerPerson ?? EMPTY_VALUE}</dd>
        </div>
        <div>
          <dt>Ônibus no total</dt>
          <dd>{EMPTY_VALUE}</dd>
        </div>
        <div>
          <dt>Lugares por dia</dt>
          <dd>{EMPTY_VALUE}</dd>
        </div>
      </dl>

      <section className={styles.checklist} aria-labelledby="event-form-checklist-title">
        <div className={styles.checklistHeader}>
          <h3 id="event-form-checklist-title" className={styles.checklistTitle}>
            Pronto para publicar
          </h3>
          <span className={styles.count}>
            {preview.readyCount} de {preview.totalCount}
          </span>
        </div>
        <ul className={styles.checks}>
          {preview.checks.map((check) => (
            <li key={check.id} className={styles.check} data-done={check.isDone || undefined}>
              <span className={styles.mark} aria-hidden="true">
                {check.isDone && <Check size={10} strokeWidth={3.5} />}
              </span>
              <span className={styles.checkText}>
                <span className={styles.checkLabel}>{check.label}</span>
                {check.detail && <span className={styles.checkDetail}>{check.detail}</span>}
              </span>
              {check.isComingSoon && <span className={styles.soon}>Em breve</span>}
              <VisuallyHidden>{check.isDone ? "Pronto" : "Pendente"}</VisuallyHidden>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
