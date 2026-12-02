"use client";

import { Button } from "@/shared/ui/button";

import styles from "./event-risk-zone.module.css";

type EventRiskZoneProps = Readonly<{
  /** `delete` no rascunho; `cancel` no evento aberto. */
  kind: "delete" | "cancel";
  disabled?: boolean;
  onAct: () => void;
}>;

const COPY = {
  delete: {
    title: "Excluir rascunho",
    description: "Apaga o evento e os dias dele. Só existe enquanto ninguém mais o vê, e não dá para desfazer.",
    action: "Excluir rascunho",
  },
  cancel: {
    title: "Cancelar evento",
    description: "Cancela todos os dias e encerra as inscrições do evento. Não dá para desfazer.",
    action: "Cancelar evento",
  },
} as const;

/** A zona de risco do formulário de edição, no padrão do `v3`: borda crítica e ação única. */
export function EventRiskZone({ kind, disabled = false, onAct }: EventRiskZoneProps) {
  const copy = COPY[kind];

  return (
    <section className={styles.root} aria-label="Zona de risco">
      <span className={styles.text}>
        <span className={styles.title}>{copy.title}</span>
        <span className={styles.description}>{copy.description}</span>
      </span>
      <Button type="button" variant="destructive" size="small" onClick={onAct} disabled={disabled}>
        {copy.action}
      </Button>
    </section>
  );
}
