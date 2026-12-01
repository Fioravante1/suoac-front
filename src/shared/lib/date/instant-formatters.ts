/*
 * Instantes da API (`passwordChangedAt`, `lockedUntil`, `lastUsedAt`...) são ISO com fuso. Lidos em UTC,
 * uma ação às 22h de São Paulo cairia no dia seguinte. O SUOAC é brasileiro, e é nesse fuso que a
 * pessoa conta o "hoje". Para datas de calendário sem hora (`2026-10-12`), use `date-formatters`.
 */
export const BRAZIL_TIME_ZONE = "America/Sao_Paulo";

const INSTANT_TIME_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: BRAZIL_TIME_ZONE,
});

const INSTANT_DATE_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: BRAZIL_TIME_ZONE,
});

const RELATIVE_TIME_FORMATTER = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });

const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const DAYS_PER_MONTH = 30;
const MONTHS_PER_YEAR = 12;

/** Hora e minuto de um instante, no fuso do Brasil ("19:50"). */
export function formatInstantTime(isoDate: string): string {
  return INSTANT_TIME_FORMATTER.format(new Date(isoDate));
}

/** Data de um instante, no fuso do Brasil ("15/08/2026"). */
export function formatInstantDate(isoDate: string): string {
  return INSTANT_DATE_FORMATTER.format(new Date(isoDate));
}

/**
 * Há quanto tempo foi um instante ("agora", "há 5 minutos", "ontem", "há 2 meses"). Escolhe a maior
 * unidade que cabe e nunca devolve fração. Um instante no futuro, de um relógio atrasado, vira "agora".
 */
export function formatElapsedTime(isoDate: string, now: Date): string {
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
