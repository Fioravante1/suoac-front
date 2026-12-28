"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAuthPermissions } from "@/shared/auth";

import { formatInteger } from "@/shared/lib";

import { getEventTabs, isEventTabActive, requestPageTop, useEventTabCounts } from "../../model";

import styles from "./event-tabs.module.css";

type EventTabsProps = Readonly<{
  eventId: string;
  circuitId: string;
  /** A congregação do usuário participa do evento. Fora dele, não há inscritos a contar. */
  isParticipating: boolean;
}>;

/**
 * Abas do painel do circuito no desktop (`SUOAC Dashboard v3.dc.html`), sob o resumo do evento.
 * Ao rolar, param no topo da janela, para trocar de aba do fim da página. São links: a aba ativa
 * vem da rota, inclusive nas subrotas, e o Tab do teclado passa por elas como por qualquer link.
 * Passageiros e Congregações mostram o total das suas listas; Passageiros leva ao detalhe do evento.
 */
export function EventTabs({ eventId, circuitId, isParticipating }: EventTabsProps) {
  const { userRole } = useAuthPermissions();
  const pathname = usePathname();
  const counts = useEventTabCounts(eventId, circuitId, { isParticipating });

  return (
    <nav className={styles.bar} aria-label="Seções do evento">
      <div className={styles.tabs}>
        {getEventTabs(eventId, userRole).map((tab) => {
          const isActive = pathname !== null && isEventTabActive(tab, pathname);
          const count = counts[tab.id];

          return (
            <Link
              key={tab.id}
              href={tab.href}
              onNavigate={() => requestPageTop(tab.href)}
              className={styles.tab}
              aria-current={isActive ? "page" : undefined}
            >
              {tab.label}
              {/* O espaço some no flex, mas separa o número do nome para o leitor de tela. */}
              {count !== undefined && " "}
              {count !== undefined && <span className={styles.count}>{formatInteger(count)}</span>}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
