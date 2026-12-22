import { EVENT_DAY_STATUSES } from "@/entities/event";
import { formatCurrency, formatWeekdayShort } from "@/shared/lib";

import { formatAudienceLabel } from "../event-congregations";
import { eventFormSchema, type EventFormValues } from "../event-form-schema";

export interface PreviewDayTile {
  key: string;
  weekday: string;
  day: string;
}

export const PREVIEW_CHECK_IDS = {
  IDENTITY: "identity",
  DATES: "dates",
  PRICING: "pricing",
  BUSES: "buses",
  CONGREGATIONS: "congregations",
} as const;

export interface PreviewCheck {
  id: (typeof PREVIEW_CHECK_IDS)[keyof typeof PREVIEW_CHECK_IDS];
  label: string;
  /** Linha de apoio sob o rótulo (ex.: "22 de 24" ou "Todas, inclusive as criadas depois"). */
  detail?: string;
  isDone: boolean;
  /** Item que depende de uma API que ainda não existe: aparece como "Em breve" e não conta. */
  isComingSoon: boolean;
}

export interface EventFormPreview {
  title: string;
  venue: string;
  dayTiles: PreviewDayTile[];
  dayCount: number;
  /** Linha de visibilidade para as congregações no painel navy (SUC-98). */
  audienceLabel: string;
  /** Valor por pessoa: o valor por dia vezes os dias ativos; `null` com o valor ainda inválido. */
  pricePerPerson: string | null;
  checks: PreviewCheck[];
  readyCount: number;
  totalCount: number;
}

const { shape } = eventFormSchema;

function isValid(schema: { safeParse: (value: unknown) => { success: boolean } }, value: unknown): boolean {
  return schema.safeParse(value).success;
}

function buildCongregationsDetail(
  allCongregations: boolean,
  selectedCount: number,
  totalCongregations: number,
): string {
  if (allCongregations) return "Todas, inclusive as criadas depois";
  if (selectedCount === 0) return "Marque pelo menos uma";
  if (totalCongregations > 0) return `${selectedCount} de ${totalCongregations}`;

  return selectedCount === 1 ? "1 marcada" : `${selectedCount} marcadas`;
}

/**
 * A prévia do painel navy: como as congregações vão ver o evento e o que falta para publicar.
 * Ônibus por dia ainda depende da Fatia 7 (SUC-11) e aparece como "Em breve", fora da contagem.
 */
export function buildEventFormPreview(values: EventFormValues, totalCongregations = 0): EventFormPreview {
  const activeDays = values.days.filter(
    (day) => day.status === EVENT_DAY_STATUSES.ACTIVE && isValid(shape.days.element.shape.date, day.date),
  );
  const dayTiles = [...activeDays]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map<PreviewDayTile>((day) => ({
      key: day.id ?? day.date,
      weekday: formatWeekdayShort(day.date),
      day: String(new Date(day.date).getUTCDate()),
    }));
  const hasValidPrice = isValid(shape.ticketPrice, values.ticketPrice);
  const pricePerDay = Number(values.ticketPrice.trim().replace(",", "."));
  const selectedCount = values.congregationIds.length;
  const congregationsOk = values.allCongregations || selectedCount > 0;
  const checks: PreviewCheck[] = [
    {
      id: PREVIEW_CHECK_IDS.IDENTITY,
      label: "Nome, tipo e local",
      isDone: isValid(shape.title, values.title) && isValid(shape.venue, values.venue),
      isComingSoon: false,
    },
    {
      id: PREVIEW_CHECK_IDS.DATES,
      label: "Datas definidas",
      isDone: values.days.length > 0 && values.days.every((day) => isValid(shape.days.element, day)),
      isComingSoon: false,
    },
    {
      id: PREVIEW_CHECK_IDS.PRICING,
      label: "Valor e prazos",
      isDone:
        hasValidPrice &&
        isValid(shape.registrationDeadline, values.registrationDeadline) &&
        isValid(shape.paymentDeadline, values.paymentDeadline),
      isComingSoon: false,
    },
    { id: PREVIEW_CHECK_IDS.BUSES, label: "Ônibus por dia", isDone: false, isComingSoon: true },
    {
      id: PREVIEW_CHECK_IDS.CONGREGATIONS,
      label: "Congregações participantes",
      detail: buildCongregationsDetail(values.allCongregations, selectedCount, totalCongregations),
      isDone: congregationsOk,
      isComingSoon: false,
    },
  ];
  const countable = checks.filter((check) => !check.isComingSoon);

  return {
    title: values.title.trim(),
    venue: values.venue.trim(),
    dayTiles,
    dayCount: activeDays.length,
    audienceLabel: formatAudienceLabel(values.allCongregations, selectedCount, totalCongregations),
    pricePerPerson: hasValidPrice ? formatCurrency(pricePerDay * activeDays.length) : null,
    checks,
    readyCount: countable.filter((check) => check.isDone).length,
    totalCount: countable.length,
  };
}
