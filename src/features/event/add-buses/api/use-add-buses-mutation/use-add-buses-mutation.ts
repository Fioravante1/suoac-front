import { queryKeys, useMutation, useQueryClient, type ActionResult } from "@/shared/api";
import { pluralize } from "@/shared/lib";
import { useToast } from "@/shared/ui/toast";

import { ADD_BUSES_ERRORS, type AddBusesPayload } from "../../model";
import { addBusesAction } from "../add-buses-action";

/**
 * Cadastra os ônibus e recarrega o que eles mudam: a ocupação, os inscritos, que podem ganhar
 * poltrona, e o painel. O erro fica com o modal.
 *
 * Recarrega também na falha: repetir o envio cria ônibus a mais, e a prévia precisa mostrar os que
 * entraram antes de a resposta se perder, ou o dia que outra pessoa cancelou.
 */
export function useAddBusesMutation(eventId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();

  function invalidateQueries() {
    void queryClient.invalidateQueries({ queryKey: queryKeys.buses.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.eventPassengers.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
  }

  return useMutation({
    // Sem rede, o modo padrão guardaria o envio para depois; com `always`, ele falha na hora.
    networkMode: "always",
    mutationFn: (payload: AddBusesPayload): Promise<ActionResult<number>> =>
      addBusesAction(eventId, payload).catch(() => ({ success: false, error: ADD_BUSES_ERRORS.UNCONFIRMED })),
    onSuccess: (result) => {
      if (!result.success) return;

      toast.success(`${result.data} ônibus ${pluralize(result.data, "adicionado", "adicionados")}.`);
    },
    onSettled: invalidateQueries,
  });
}
