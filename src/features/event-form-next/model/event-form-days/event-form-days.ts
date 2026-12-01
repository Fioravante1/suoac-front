import { buildEmptyDay, type EventFormDayValues } from "../event-form-schema";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function addOneDay(date: string): string {
  return new Date(new Date(`${date}T00:00:00.000Z`).getTime() + MS_PER_DAY).toISOString().slice(0, 10);
}

/**
 * O dia que "Adicionar dia" acrescenta: o dia seguinte à última data escolhida, com os horários
 * do último dia, para quem monta um congresso de vários dias preencher uma vez só. Sem data
 * escolhida em nenhum dia, o novo vem sem data.
 */
export function buildNextDay(days: readonly EventFormDayValues[]): EventFormDayValues {
  const lastDate = days
    .map((day) => day.date)
    .filter((date) => DATE_REGEX.test(date))
    .sort()
    .at(-1);
  const reference = days.at(-1);

  return buildEmptyDay({
    date: lastDate ? addOneDay(lastDate) : "",
    ...(reference ? { departureTime: reference.departureTime, returnTime: reference.returnTime } : {}),
  });
}
