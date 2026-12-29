"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Bell, ChevronDown, Search } from "lucide-react";

import { congregationDetailOptions, formatCongregationScope } from "@/entities/congregation";

import { formatCircuitName, ownCircuitOptions } from "@/entities/circuit";
import { EVENT_STATUSES, EventStatusDot } from "@/entities/event";
import { EventSwitcherSheet, useEventSwitcher } from "@/features/select-event";
import { useQuery } from "@/shared/api";
import { useAuth, useAuthPermissions } from "@/shared/auth";
import { routes } from "@/shared/config";
import { getInitials } from "@/shared/lib";
import { Spinner } from "@/shared/ui/spinner";

import { useEventFormActions } from "../../model";
import { EventStatusPill } from "../event-status-pill";
import { ComingSoonButton } from "../coming-soon-button";

import styles from "./panel-top-bar.module.css";

/**
 * O topo do painel no celular e no tablet (`SUOAC Dashboard Mobile.dc.html`, abaixo de 1280px): o
 * circuito e o evento selecionado, que abre a sheet de eventos; busca e notificações, que esperam a
 * Fatia 9 (SUC-13); e o avatar, que leva à tela Mais. No desktop quem faz o papel é a faixa do evento.
 *
 * Navegação e escopo respeitam o papel do usuário autenticado.
 *
 * Precisa do `SelectedEventProvider`, que o shell novo monta junto (SUC-115).
 */
export function PanelTopBar() {
  const { user } = useAuth();
  const { isCircuitUser, userCongregationId, isCongregationAssistant } = useAuthPermissions();
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const switcher = useEventSwitcher({ isOpen: isSwitcherOpen });
  const formActions = useEventFormActions();
  // Cada papel consulta apenas o escopo mostrado no topo.
  const { data: circuit } = useQuery({
    ...ownCircuitOptions(user?.circuitId ?? ""),
    enabled: isCircuitUser && Boolean(user?.circuitId),
  });

  const { data: congregation } = useQuery({
    ...congregationDetailOptions(userCongregationId ?? ""),
    enabled: !isCircuitUser && Boolean(userCongregationId),
  });
  if (!user) return null;

  const { current, isCurrentLoading, isSelecting } = switcher;
  const isCurrentPending = current === undefined && isCurrentLoading;
  const isCurrentUnavailable = current === undefined && !isCurrentLoading;
  const hasNoCurrent = current === null;

  return (
    <header className={styles.bar}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.event}
        aria-haspopup="dialog"
        aria-busy={isSelecting}
        onClick={() => setIsSwitcherOpen(true)}
        onPointerEnter={switcher.prefetchEvents}
        onFocus={switcher.prefetchEvents}
      >
        {isCircuitUser && circuit && <span className={styles.circuit}>{formatCircuitName(circuit)}</span>}
        {!isCircuitUser && congregation && (
          <span className={styles.circuit}>{formatCongregationScope(congregation)}</span>
        )}
        <span className={styles.title}>
          {current && (
            <>
              <EventStatusDot variant={current.statusVariant} surface="navy" />
              <span className={styles.titleText}>{current.title}</span>
              {current.status === EVENT_STATUSES.DRAFT && <EventStatusPill status={EVENT_STATUSES.DRAFT} />}
              {current.status === EVENT_STATUSES.CANCELLED && <EventStatusPill status={EVENT_STATUSES.CANCELLED} />}
            </>
          )}
          {hasNoCurrent && (
            <>
              <EventStatusDot variant="neutral" surface="navy" />
              <span className={styles.titleText}>Nenhum evento ativo</span>
            </>
          )}
          {isCurrentPending && <span className={styles.titleText}>Carregando evento…</span>}
          {isCurrentUnavailable && <span className={styles.titleText}>Escolha um evento</span>}
          {isSelecting && <Spinner size="small" />}
          {!isSelecting && <ChevronDown className={styles.chevron} size={15} strokeWidth={2.2} aria-hidden="true" />}
        </span>
      </button>

      {!isCircuitUser && (
        <span className={styles.rolePill}>{isCongregationAssistant ? "Assistente" : "Coord. do arranjo"}</span>
      )}
      <ComingSoonButton icon={Search} label="Buscar" />
      <ComingSoonButton icon={Bell} label="Notificações" />

      <Link
        href={routes.more}
        className={styles.account}
        aria-label={`Conta de ${user.name}, ${getInitials(user.name)}`}
      >
        <span className={styles.avatar} aria-hidden="true">
          {getInitials(user.name)}
        </span>
      </Link>

      <EventSwitcherSheet
        open={isSwitcherOpen}
        onClose={() => setIsSwitcherOpen(false)}
        onCreateEvent={formActions.openCreate}
        onEditEvent={formActions.openEdit}
        returnFocusRef={triggerRef}
      />
    </header>
  );
}
