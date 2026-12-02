/** Circuito como a API o devolve (`GET /circuits/me`), sem as datas de auditoria. */
export interface Circuit {
  id: string;
  /** Identificador do circuito, como `SP-17`. A palavra "Circuito" fica com quem exibe. */
  name: string;
  city: string;
  /** UF em duas letras maiúsculas. */
  state: string;
  /**
   * Congregações ativas do circuito. Opcional porque o front pode sair antes da API (SUC-123): sem ele,
   * `formatCircuitDetails` cai na cidade e UF.
   */
  congregationCount?: number;
  /** Assistentes ativos do circuito, do mais antigo ao mais novo; vazio sem assistente. */
  assistants?: CircuitAssistant[];
}

export interface CircuitAssistant {
  id: string;
  name: string;
}

/** "Circuito SP-17": o nome como aparece na faixa do evento e no menu da conta. */
export function formatCircuitName(circuit: Pick<Circuit, "name">): string {
  return `Circuito ${circuit.name}`;
}

/** "Campinas, SP": a cidade e a UF do circuito. */
export function formatCircuitLocation(circuit: Pick<Circuit, "city" | "state">): string {
  return `${circuit.city}, ${circuit.state}`;
}

/**
 * A linha de baixo do bloco "Circuito" do menu da conta: "12 congregações · assistente: Paulo Santos".
 * Sem a contagem, que a API antiga não manda, mostra a cidade e a UF.
 */
export function formatCircuitDetails(
  circuit: Pick<Circuit, "city" | "state" | "congregationCount" | "assistants">,
): string {
  const count = circuit.congregationCount;
  // `typeof`, e não `=== undefined`: o dado chega sem validação, e `null` não pode virar "null congregações".
  if (typeof count !== "number") return formatCircuitLocation(circuit);

  const congregations = `${count} ${count === 1 ? "congregação" : "congregações"}`;
  const assistants = circuit.assistants ?? [];
  if (assistants.length === 0) return congregations;

  const label = assistants.length === 1 ? "assistente" : "assistentes";
  return `${congregations} · ${label}: ${assistants.map((assistant) => assistant.name).join(", ")}`;
}

export interface CircuitSummary {
  activeCongregationCount: number;
  activeCoordinatorCount: number;
  pendingInvitationCount: number;
}
