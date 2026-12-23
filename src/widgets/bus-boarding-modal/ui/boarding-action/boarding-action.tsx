import type { LucideIcon } from "lucide-react";

import styles from "./boarding-action.module.css";

type BoardingActionProps = Readonly<{
  label: string;
  /** Sem ela a ação ainda não existe: aparece desativada, com "Em breve". */
  onClick?: () => void;
  /** `primary-on-compact` é a ação principal no sheet do celular e secundária nas outras larguras. */
  variant?: "primary" | "secondary" | "primary-on-compact";
  icon?: LucideIcon;
  disabled?: boolean;
  /** Mantém o foco no botão enquanto a ação corre: `aria-disabled`, e não `disabled`. */
  isBusy?: boolean;
  describedBy?: string;
  className?: string;
}>;

/** Botão das ações do embarque, com a altura do desenho em cada largura. */
export function BoardingAction({
  label,
  onClick,
  variant = "secondary",
  icon: Icon,
  disabled = false,
  isBusy = false,
  describedBy,
  className,
}: BoardingActionProps) {
  const isComingSoon = !onClick;

  return (
    <button
      type="button"
      className={[styles.action, className].filter(Boolean).join(" ")}
      data-variant={isComingSoon ? "coming-soon" : variant}
      disabled={disabled}
      aria-disabled={isComingSoon || isBusy || undefined}
      aria-busy={isBusy || undefined}
      aria-describedby={describedBy}
      onClick={isBusy ? undefined : onClick}
    >
      {Icon && <Icon size={16} strokeWidth={2} aria-hidden="true" />}
      {label}
      {isComingSoon && <span className={styles.soon}>Em breve</span>}
    </button>
  );
}
