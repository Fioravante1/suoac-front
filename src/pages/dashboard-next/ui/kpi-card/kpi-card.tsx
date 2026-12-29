import { useRef } from "react";
import Link from "next/link";

import { Skeleton } from "@/shared/ui/skeleton";

import type { OverviewIndicator } from "../../model";

import styles from "./kpi-card.module.css";

type KpiCardProps = Readonly<{
  /** O rótulo enquanto não há indicador. */
  label: string;
  /** `undefined` enquanto carrega e quando a consulta falha. */
  indicator: OverviewIndicator | undefined;
  hasFailed?: boolean;
  onRetry?: () => void;
  /** No celular e no tablet, o cartão leva à tela do assunto. */
  href?: string;
}>;

/**
 * Um indicador da Visão geral. A falha de um não esconde os outros. A moldura é a mesma em todos os
 * estados: é ela que guarda o foco entre a nova tentativa, que tira o botão da tela, e o resultado.
 */
export function KpiCard({ label, indicator, hasFailed = false, onRetry, href }: KpiCardProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const isLoading = !indicator && !hasFailed;
  const content = indicator && (
    <>
      <span className={styles.label}>{indicator.label}</span>
      <span className={styles.value} data-tone={indicator.tone}>
        {indicator.value}
      </span>
      {indicator.detail && <span className={styles.detail}>{indicator.detail}</span>}
    </>
  );

  function retry() {
    frameRef.current?.focus();
    onRetry?.();
  }

  return (
    <div ref={frameRef} tabIndex={-1} role="group" aria-label={indicator?.label ?? label} className={styles.frame}>
      {content && href && (
        <Link href={href} className={styles.card}>
          {content}
        </Link>
      )}

      {content && !href && <div className={styles.card}>{content}</div>}

      {isLoading && (
        <div className={styles.card}>
          <span className={styles.label}>{label}</span>
          <div className={styles.loading} role="status" aria-label={`Carregando: ${label}`}>
            <Skeleton width="60%" height="1.5rem" />
            <Skeleton width="80%" height="0.75rem" />
          </div>
        </div>
      )}

      {!indicator && hasFailed && (
        <div className={styles.card}>
          <span className={styles.label}>{label}</span>
          <div className={styles.failure} role="alert">
            <span className={styles.detail}>Não foi possível carregar.</span>
            <button type="button" className={styles.retry} onClick={retry} aria-label={`Tentar novamente: ${label}`}>
              Tentar novamente
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
