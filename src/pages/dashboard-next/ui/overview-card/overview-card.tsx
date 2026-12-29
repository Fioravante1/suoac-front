import { useId, type ReactNode, type Ref } from "react";

import styles from "./overview-card.module.css";

type OverviewCardProps = Readonly<{
  title: string;
  /** O que vai ao lado do título: contador, link ou marcador. */
  aside?: ReactNode;
  /** O bloco recebe o foco quando o botão usado some da tela. */
  ref?: Ref<HTMLElement>;
  children: ReactNode;
}>;

/** Bloco da Visão geral: a superfície e o título, iguais em todos. */
export function OverviewCard({ title, aside, ref, children }: OverviewCardProps) {
  const titleId = useId();

  return (
    <section ref={ref} tabIndex={-1} className={styles.card} aria-labelledby={titleId}>
      <header className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {aside}
      </header>
      {children}
    </section>
  );
}
