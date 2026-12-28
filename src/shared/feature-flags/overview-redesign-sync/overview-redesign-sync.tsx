"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { SkeletonCardGrid } from "@/shared/ui/skeleton";

import styles from "./overview-redesign-sync.module.css";

const LayoutDecisionContext = createContext<boolean | null>(null);

type OverviewRedesignProps = Readonly<{
  /** O que `isOverviewRedesignEnabled` respondeu a quem monta este componente. */
  isRedesigned: boolean;
  children: ReactNode;
}>;

/** Guarda a decisão com que o layout privado foi montado, para a página conferir a dela. */
export function OverviewRedesignProvider({ isRedesigned, children }: OverviewRedesignProps) {
  return <LayoutDecisionContext value={isRedesigned}>{children}</LayoutDecisionContext>;
}

/**
 * Só mostra a página quando o layout foi montado com a mesma decisão.
 *
 * Na navegação por link, o Next reaproveita o layout e renderiza só a página. Se a flag mudou com a aba
 * aberta, a tela nova cairia no shell antigo, ou a v1 ficaria fora da contenção clara. O
 * `router.refresh()` busca os dois na mesma requisição, e eles voltam a concordar.
 */
export function OverviewRedesignSync({ isRedesigned, children }: OverviewRedesignProps) {
  const router = useRouter();
  const isLayoutStale = useContext(LayoutDecisionContext) !== isRedesigned;

  useEffect(() => {
    if (isLayoutStale) router.refresh();
  }, [isLayoutStale, router]);

  if (isLayoutStale) return <SkeletonCardGrid className={styles.loading} />;

  return children;
}
