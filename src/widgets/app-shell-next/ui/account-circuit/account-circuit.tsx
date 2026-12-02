import { congregationDetailOptions, formatCongregationScope } from "@/entities/congregation";
import { useAuthPermissions } from "@/shared/auth";

import { formatCircuitDetails, formatCircuitName, ownCircuitOptions } from "@/entities/circuit";
import { useQuery } from "@/shared/api";
import { Skeleton } from "@/shared/ui/skeleton";

import styles from "./account-circuit.module.css";

type AccountCircuitProps = Readonly<{
  circuitId: string;
}>;

/**
 * Bloco "Circuito" do menu da conta. Abaixo do nome, o circuito mostra a contagem de congregações e
 * os assistentes (`GET /circuits/me`, SUC-123); se a API ainda não os mandar, a cidade e a UF.
 */
export function AccountCircuit({ circuitId }: AccountCircuitProps) {
  // `isLoading`, e não `isPending`: consulta desabilitada (sessão sem circuito) fica pendente
  // para sempre, e o bloco mostraria o carregamento sem fim.
  const { data: circuit, isLoading, isError, isFetching, refetch } = useQuery(ownCircuitOptions(circuitId));

  const { isCircuitUser, userCongregationId } = useAuthPermissions();
  const congregation = useQuery({
    ...congregationDetailOptions(userCongregationId ?? ""),
    enabled: !isCircuitUser && Boolean(userCongregationId),
  });
  const isFailed = (isError && !circuit) || (!isCircuitUser && congregation.isError && !congregation.data);
  const hasScope = Boolean(circuit && (isCircuitUser || congregation.data));
  const scopeName = isCircuitUser ? "o circuito" : "a congregação";

  return (
    <div className={styles.circuit}>
      <span className={styles.label}>{isCircuitUser ? "Circuito" : "Congregação"}</span>

      {hasScope && circuit && (
        <>
          <span className={styles.name}>
            {!isCircuitUser && congregation.data
              ? formatCongregationScope(congregation.data)
              : formatCircuitName(circuit)}
          </span>
          <span className={styles.location}>
            {isCircuitUser ? formatCircuitDetails(circuit) : formatCircuitName(circuit)}
          </span>
        </>
      )}

      {(isLoading || congregation.isLoading) && (
        <span className={styles.loading} role="status" aria-label={`Carregando ${scopeName}`}>
          <Skeleton className={styles.loadingName} />
          <Skeleton className={styles.loadingLocation} />
        </span>
      )}

      {isFailed && (
        <span className={styles.failure}>
          <span className={styles.location}>Não foi possível carregar {scopeName}.</span>
          <button
            type="button"
            className={styles.retry}
            onClick={() => {
              refetch();
              if (!isCircuitUser) congregation.refetch();
            }}
            disabled={isFetching}
          >
            Tentar de novo
          </button>
        </span>
      )}
    </div>
  );
}
