import { Info } from "lucide-react";

import { teamMembersOptions } from "@/features/manage-congregation-team";
import { useQuery } from "@/shared/api";
import { USER_ROLES } from "@/shared/auth";

import styles from "./assistant-notice.module.css";

type AssistantNoticeProps = Readonly<{ congregationId: string }>;

/**
 * O que cabe ao assistente. Só no desktop: no celular e no tablet, o resumo do evento do shell já
 * traz este aviso. Só cita o nome quando há uma pessoa só no papel: sem ele, o texto continua inteiro.
 */
export function AssistantNotice({ congregationId }: AssistantNoticeProps) {
  const { data: members } = useQuery(teamMembersOptions(congregationId));
  const coordinators = members?.filter(({ role }) => role === USER_ROLES.CONGREGATION_COORDINATOR) ?? [];
  const coordinator = coordinators.length === 1 ? coordinators[0] : null;

  return (
    <p className={styles.notice}>
      <Info size={18} strokeWidth={2} aria-hidden="true" className={styles.icon} />
      <span>
        Você é assistente: cadastra passageiros e registra pagamentos. Finalizar a lista fica com
        {coordinator ? ` ${coordinator.name}, ` : " o "}
        coordenador do arranjo de ônibus na congregação.
      </span>
    </p>
  );
}
