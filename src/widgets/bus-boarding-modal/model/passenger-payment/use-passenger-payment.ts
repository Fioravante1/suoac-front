import { useEffect, useRef, useState } from "react";

import { eventPassengerDetailOptions } from "@/entities/event-passenger";
import { useQuery, useQueryClient } from "@/shared/api";
import { useToast } from "@/shared/ui/toast";

/**
 * Abre os pagamentos de um passageiro. A lista do ônibus só traz o status; valores e saldo vêm da
 * inscrição, buscada na hora. Aberta, ela segue observada, e o saldo acompanha cada registro.
 *
 * `selectedId` é quem está na ficha: se a pessoa escolheu outro ou começou uma troca durante a busca,
 * o resultado chega tarde e é descartado.
 */
export function usePassengerPayment(selectedId: string | null) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [passengerId, setPassengerId] = useState<string | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const latestSelectedId = useRef(selectedId);
  useEffect(() => {
    latestSelectedId.current = selectedId;
  }, [selectedId]);
  const { data } = useQuery({
    ...eventPassengerDetailOptions(passengerId ?? ""),
    enabled: passengerId !== null,
    throwOnError: false,
  });

  async function open(id: string) {
    setOpeningId(id);

    try {
      await queryClient.fetchQuery(eventPassengerDetailOptions(id));
      if (latestSelectedId.current === id) setPassengerId(id);
    } catch {
      if (latestSelectedId.current === id) toast.error("Não foi possível abrir os pagamentos. Tente novamente.");
    } finally {
      setOpeningId((current) => (current === id ? null : current));
    }
  }

  return {
    eventPassenger: passengerId === null ? null : (data ?? null),
    isOpening: openingId !== null && openingId === selectedId,
    open,
    close: () => setPassengerId(null),
  };
}
