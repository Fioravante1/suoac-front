import { useRef } from "react";
import Link from "next/link";

import { teamMembersOptions } from "@/features/manage-congregation-team";
import { useQuery } from "@/shared/api";
import { USER_ROLE_LABELS } from "@/shared/auth";
import { routes } from "@/shared/config";
import { getInitials } from "@/shared/lib";
import { PanelErrorState } from "@/shared/ui/panel-error-state";
import { SkeletonTableRows } from "@/shared/ui/skeleton";

import { OverviewCard } from "../overview-card";

import styles from "./team-card.module.css";

type TeamCardProps = Readonly<{
  congregationId: string;
  /** Só o coordenador do arranjo de ônibus na congregação gerencia a equipe. */
  canManage: boolean;
}>;

/** Quem cuida da lista da congregação. */
export function TeamCard({ congregationId, canManage }: TeamCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const { data: members, isError, refetch } = useQuery(teamMembersOptions(congregationId));

  function retry() {
    cardRef.current?.focus();
    void refetch();
  }

  return (
    <OverviewCard
      ref={cardRef}
      title="Equipe"
      aside={
        canManage && (
          <Link href={routes.team} className={styles.link} aria-label="Gerenciar a equipe">
            Gerenciar
          </Link>
        )
      }
    >
      {!members && !isError && <SkeletonTableRows rows={2} />}
      {!members && isError && <PanelErrorState title="Não foi possível carregar a equipe" onRetry={retry} />}
      {members?.length === 0 && <p className={styles.empty}>Ninguém cuida desta congregação ainda.</p>}

      {members && members.length > 0 && (
        <ul className={styles.list}>
          {members.map(({ id, name, role }) => (
            <li key={id} className={styles.member} data-role={role}>
              <span className={styles.avatar} aria-hidden="true">
                {getInitials(name)}
              </span>
              <span className={styles.text}>
                <span className={styles.name}>{name}</span>
                <span className={styles.role}>{USER_ROLE_LABELS[role]}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </OverviewCard>
  );
}
