// Do modulo, nao do barril `@/shared/lib`: a Server Action do primeiro acesso importa este arquivo, e o
// barril reexporta hooks "use client" (ver o comentario em `change-password-schema`).
import { BRAZIL_TIME_ZONE, formatInstantDate, formatInstantTime, toDateStringInTimeZone } from "@/shared/lib/date";

const SECONDS_PER_MINUTE = 60;

/** Quando a senha mudou: "Hoje, 14:30" no proprio dia e "15/08/2026, 14:30" depois. */
export function formatChangedAt(isoDate: string, now: Date): string {
  const changedAt = new Date(isoDate);
  const time = formatInstantTime(isoDate);

  if (toDateStringInTimeZone(changedAt, BRAZIL_TIME_ZONE) === toDateStringInTimeZone(now, BRAZIL_TIME_ZONE)) {
    return `Hoje, ${time}`;
  }

  // Data e hora em dois formatadores, e nao um so: o separador entre elas muda de versao para versao do ICU.
  return `${formatInstantDate(isoDate)}, ${time}`;
}

/** Contagem regressiva do reenvio, "0:59". */
export function formatCountdown(totalSeconds: number): string {
  const seconds = Math.max(0, totalSeconds);

  return `${Math.floor(seconds / SECONDS_PER_MINUTE)}:${String(seconds % SECONDS_PER_MINUTE).padStart(2, "0")}`;
}

/** "Senha atual incorreta · 4 tentativas restantes"; sem a contagem da API, so a recusa. */
export function describeWrongCurrentPassword(remainingAttempts: number | undefined): string {
  if (remainingAttempts === undefined) return "Senha atual incorreta.";
  if (remainingAttempts === 1) return "Senha atual incorreta · 1 tentativa restante";

  return `Senha atual incorreta · ${remainingAttempts} tentativas restantes`;
}
