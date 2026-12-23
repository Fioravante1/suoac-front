import type { LucideIcon } from "lucide-react";

import styles from "./occupancy-action.module.css";

type OccupancyActionProps = Readonly<{
  label: string;
  /** Sem ela a ação ainda não existe na página: aparece desativada, com "Em breve". */
  onClick?: () => void;
  /** `ghost` perde o contorno só no celular; nas outras larguras é igual ao `secondary`. */
  variant?: "primary" | "secondary" | "ghost";
  size?: "default" | "large";
  icon?: LucideIcon;
}>;

/** Botão das ações da ocupação, com a altura do desenho em cada largura. */
export function OccupancyAction({
  label,
  onClick,
  variant = "secondary",
  size = "default",
  icon: Icon,
}: OccupancyActionProps) {
  const isComingSoon = !onClick;

  return (
    <button
      type="button"
      className={styles.action}
      data-variant={isComingSoon ? "coming-soon" : variant}
      data-size={size}
      aria-disabled={isComingSoon || undefined}
      onClick={onClick}
    >
      {Icon && <Icon size={16} strokeWidth={2} aria-hidden="true" />}
      {label}
      {isComingSoon && <span className={styles.soon}>Em breve</span>}
    </button>
  );
}
