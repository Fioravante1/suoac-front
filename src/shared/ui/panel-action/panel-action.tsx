import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import styles from "./panel-action.module.css";

type PanelActionProps = Readonly<{
  label: string;
  /** Sem `onClick` nem `href`, a ação ainda não existe: aparece desativada, com "Em breve". */
  onClick?: () => void;
  /** Leva a outra tela: vira link, com a mesma aparência. */
  href?: string;
  /** `ghost` perde o contorno só no celular; `text` não tem contorno em largura nenhuma. */
  variant?: "primary" | "secondary" | "ghost" | "text";
  size?: "default" | "large";
  icon?: LucideIcon;
  /** Id do texto que diz a que a ação se refere, quando o mesmo rótulo se repete na tela. */
  describedBy?: string;
}>;

/** Botão das ações dos blocos do painel, com a altura do desenho em cada largura. */
export function PanelAction({
  label,
  onClick,
  href,
  variant = "secondary",
  size = "default",
  icon: Icon,
  describedBy,
}: PanelActionProps) {
  const isComingSoon = !onClick && !href;
  const content = (
    <>
      {Icon && <Icon size={16} strokeWidth={2} aria-hidden="true" />}
      {label}
      {isComingSoon && <span className={styles.soon}>Em breve</span>}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={styles.action}
        data-variant={variant}
        data-size={size}
        aria-describedby={describedBy}
        onClick={onClick}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={styles.action}
      data-variant={isComingSoon ? "coming-soon" : variant}
      data-size={size}
      aria-disabled={isComingSoon || undefined}
      aria-describedby={describedBy}
      onClick={onClick}
    >
      {content}
    </button>
  );
}
