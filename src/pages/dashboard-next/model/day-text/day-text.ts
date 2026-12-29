import { formatWeekday } from "@/shared/lib";

/** "no domingo" ou "na sexta-feira". */
export function describeOnWeekday(date: string): string {
  const name = formatWeekday(date);

  return `${name.endsWith("-feira") ? "na" : "no"} ${name}`;
}

/** Quanto falta para um dia que ainda não passou: "hoje", "amanhã" ou "em 5 dias". */
export function describeDaysRemaining(days: number): string {
  if (days === 0) return "hoje";
  if (days === 1) return "amanhã";

  return `em ${days} dias`;
}
