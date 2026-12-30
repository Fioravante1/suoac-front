"use client";

import { useQueryClient } from "@/shared/api";
import { READ_TIMEOUT_MESSAGE, isApiUnavailableError } from "@/shared/api/request-timeout";
import { hardNavigate } from "@/shared/lib";
import { Button } from "@/shared/ui/button";
import { ErrorState } from "@/shared/ui/error-state";

const DEFAULT_DESCRIPTION = "Estamos com dificuldades para carregar esta página. Tente novamente ou volte ao início.";

export default function PrivateError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  const queryClient = useQueryClient();

  function handleRetry() {
    queryClient.resetQueries();
    unstable_retry();
  }

  return (
    <ErrorState
      illustration={<img src="/empty_state_onibus_sem_fundo.png" alt="" width={650} height={325} />}
      title="Ops, algo não saiu como esperado"
      description={isApiUnavailableError(error) ? READ_TIMEOUT_MESSAGE : DEFAULT_DESCRIPTION}
      action={<Button onClick={handleRetry}>Tentar novamente</Button>}
      secondaryAction={
        <Button variant="ghost" onClick={() => hardNavigate("/")}>
          Voltar ao início
        </Button>
      }
    />
  );
}
