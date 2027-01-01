import type { Event } from "@/entities/event";
import { fetchRead, queryKeys, readPaths } from "@/shared/api";

export function selectedEventOptions(circuitId: string) {
  return {
    queryKey: queryKeys.events.selected(circuitId),
    queryFn: () => fetchRead<Event | null>(readPaths.events.selected),
    enabled: Boolean(circuitId),
    // A falha vira o estado de erro do painel. Subir para o error boundary derrubaria
    // o layout inteiro, e não só a área que depende do evento.
    throwOnError: false,
  } as const;
}
