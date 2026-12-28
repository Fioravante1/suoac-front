"use client";

import { useSelectedEvent } from "@/features/select-event";
import { useAuthPermissions } from "@/shared/auth";
import { VisuallyHidden } from "@/shared/ui/visually-hidden";

import { CircuitOverview } from "../circuit-overview";
import { CongregationOverview } from "../congregation-overview";

import styles from "./dashboard-next-page.module.css";

/**
 * Visão geral do evento selecionado no shell novo: a do circuito ou a da congregação, pelo papel. O
 * resumo do evento, as etapas, as abas, Finalizar lista e os estados sem evento, rascunho e
 * cancelado do circuito são do shell.
 */
export function DashboardNextPage() {
  const selection = useSelectedEvent();
  const { isCircuitUser, isCongregationAssistant, userCongregationId, userRole } = useAuthPermissions();
  const event = selection?.event;

  if (!event || !userRole) return null;
  if (!isCircuitUser && !userCongregationId) return null;

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>
        <VisuallyHidden>Visão geral</VisuallyHidden>
      </h1>
      {/* A chave fecha o que estiver aberto quando o evento muda: dia e ônibus são do anterior. */}
      {isCircuitUser && <CircuitOverview key={event.id} event={event} userRole={userRole} />}
      {!isCircuitUser && userCongregationId && (
        <CongregationOverview event={event} congregationId={userCongregationId} isAssistant={isCongregationAssistant} />
      )}
    </main>
  );
}
