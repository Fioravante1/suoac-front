"use client";

import { useSelectedEvent } from "@/features/select-event";
import { useAuthPermissions } from "@/shared/auth";
import { VisuallyHidden } from "@/shared/ui/visually-hidden";

import { CircuitOverview } from "../circuit-overview";
import { CongregationOverview } from "../congregation-overview";
import { CongregationWithoutEvent } from "../congregation-without-event";

import styles from "./dashboard-next-page.module.css";

/**
 * Visão geral do evento selecionado no shell novo: a do circuito ou a da congregação, pelo papel. O
 * resumo do evento, as etapas, as abas, Finalizar lista e os estados sem evento, rascunho e
 * cancelado do circuito são do shell. O sem evento da congregação é daqui.
 */
export function DashboardNextPage() {
  const selection = useSelectedEvent();
  const { isCircuitUser, isCongregationAssistant, userCongregationId, userRole } = useAuthPermissions();
  const event = selection?.event;
  // `null` é a resposta "não há evento"; `undefined`, a que ainda não chegou ou falhou, é do shell.
  const isCongregationWithoutEvent = event === null && !isCircuitUser;

  if (!selection || !userRole) return null;
  if (!isCircuitUser && !userCongregationId) return null;
  if (!event && !isCongregationWithoutEvent) return null;

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>
        <VisuallyHidden>Visão geral</VisuallyHidden>
      </h1>
      {isCongregationWithoutEvent && <CongregationWithoutEvent />}
      {/* A chave fecha o que estiver aberto quando o evento muda: dia e ônibus são do anterior. */}
      {event && isCircuitUser && <CircuitOverview key={event.id} event={event} userRole={userRole} />}
      {event && !isCircuitUser && userCongregationId && (
        <CongregationOverview event={event} congregationId={userCongregationId} isAssistant={isCongregationAssistant} />
      )}
    </main>
  );
}
