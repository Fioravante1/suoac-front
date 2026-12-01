// Do modulo, nao do barril `@/shared/lib`: a Server Action do primeiro acesso importa este arquivo, e o
// barril reexporta hooks "use client" (ver o comentario em `change-password-schema`).
import { toDateStringInTimeZone } from "@/shared/lib/date";

/*
 * Instantes da API (`passwordChangedAt`, `lockedUntil`...) sao ISO com fuso: lidos como data de
 * calendario em UTC, uma troca as 22h de Sao Paulo cairia no dia seguinte. O SUOAC e brasileiro, e
 * e nesse fuso que a pessoa conta o "hoje".
 */
const TIME_ZONE = "America/Sao_Paulo";

const RELATIVE_TIME_FORMATTER = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });
const CLOCK_TIME_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TIME_ZONE,
});
const DATE_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: TIME_ZONE,
});

const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const DAYS_PER_MONTH = 30;
const MONTHS_PER_YEAR = 12;

/**
 * Ha quanto tempo foi o ultimo acesso dos outros dispositivos ("ha 2 dias", "ontem", "agora").
 * Escolhe a maior unidade que cabe, e nunca devolve fracao.
 */
export function formatLastAccess(isoDate: string, now: Date): string {
  const elapsedSeconds = Math.max(0, Math.floor((now.getTime() - new Date(isoDate).getTime()) / 1000));
  const minutes = Math.floor(elapsedSeconds / SECONDS_PER_MINUTE);
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const days = Math.floor(hours / HOURS_PER_DAY);
  const months = Math.floor(days / DAYS_PER_MONTH);

  if (minutes < 1) return RELATIVE_TIME_FORMATTER.format(0, "second");
  if (hours < 1) return RELATIVE_TIME_FORMATTER.format(-minutes, "minute");
  if (days < 1) return RELATIVE_TIME_FORMATTER.format(-hours, "hour");
  if (months < 1) return RELATIVE_TIME_FORMATTER.format(-days, "day");
  if (months < MONTHS_PER_YEAR) return RELATIVE_TIME_FORMATTER.format(-months, "month");

  return RELATIVE_TIME_FORMATTER.format(-Math.floor(months / MONTHS_PER_YEAR), "year");
}

/** Hora e minuto no fuso do Brasil ("19:50"). */
export function formatClockTime(isoDate: string): string {
  return CLOCK_TIME_FORMATTER.format(new Date(isoDate));
}

/** Data de um instante, no fuso do Brasil ("15/08/2026"). */
export function formatInstantDate(isoDate: string): string {
  return DATE_FORMATTER.format(new Date(isoDate));
}

/** Quando a senha mudou: "Hoje, 14:30" no proprio dia e "15/08/2026, 14:30" depois. */
export function formatChangedAt(isoDate: string, now: Date): string {
  const changedAt = new Date(isoDate);
  const time = CLOCK_TIME_FORMATTER.format(changedAt);

  if (toDateStringInTimeZone(changedAt, TIME_ZONE) === toDateStringInTimeZone(now, TIME_ZONE)) {
    return `Hoje, ${time}`;
  }

  // Data e hora em dois formatadores, e nao um so: o separador entre elas muda de versao para versao do ICU.
  return `${DATE_FORMATTER.format(changedAt)}, ${time}`;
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
