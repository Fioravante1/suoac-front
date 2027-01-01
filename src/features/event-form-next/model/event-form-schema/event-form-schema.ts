import { z } from "zod";

import {
  EVENT_DAY_STATUSES,
  EVENT_TYPE_VALUES,
  EVENT_TYPES,
  MAX_EVENT_DAYS,
  toEventCalendarDate,
  type Event,
  type EventType,
} from "@/entities/event";

const DATE_MESSAGE = "Informe uma data válida.";
export const TIME_MESSAGE = "Informe um horário no formato HH:mm.";
const CURRENCY_REGEX = /^\d+(?:[,.]\d{1,2})?$/;
const TIME_REGEX = /^\d{2}:\d{2}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const DEFAULT_DEPARTURE_TIME = "06:00";
export const DEFAULT_RETURN_TIME = "18:00";

function isValidDate(value: string): boolean {
  return DATE_REGEX.test(value) && !Number.isNaN(new Date(`${value}T00:00:00.000Z`).getTime());
}

/**
 * Quantos dias o tipo aceita: a assembleia é de 1 dia e os demais, até 14. O limite de 7 dias do
 * tipo Outro vale só no formato legado (`date` + `endDate`); com `days[]` a API aceita 14.
 */
export function getMaxEventDays(type: EventType): number {
  if (type === EVENT_TYPES.ASSEMBLY) return 1;
  return MAX_EVENT_DAYS;
}

const daySchema = z.object({
  /** Id do dia já salvo; ausente no dia que ainda não foi enviado. */
  id: z.string().optional(),
  status: z.enum([EVENT_DAY_STATUSES.ACTIVE, EVENT_DAY_STATUSES.CANCELLED]),
  date: z.string().refine(isValidDate, DATE_MESSAGE),
  departureTime: z.string().regex(TIME_REGEX, TIME_MESSAGE),
  returnTime: z.string().regex(TIME_REGEX, TIME_MESSAGE),
});

export const eventFormSchema = z
  .object({
    type: z.enum(EVENT_TYPE_VALUES, { error: "Selecione o tipo de evento." }),
    title: z.string().trim().min(2, "Informe pelo menos 2 caracteres.").max(200, "Use no máximo 200 caracteres."),
    venue: z.string().trim().min(2, "Informe pelo menos 2 caracteres.").max(200, "Use no máximo 200 caracteres."),
    ticketPrice: z
      .string()
      .trim()
      .min(1, "Informe o valor por dia.")
      .regex(CURRENCY_REGEX, "Use um valor válido com até 2 casas decimais."),
    registrationDeadline: z.string().refine(isValidDate, DATE_MESSAGE),
    paymentDeadline: z.string().refine(isValidDate, DATE_MESSAGE),
    observations: z.string().trim().max(1000, "Use no máximo 1000 caracteres.").optional(),
    allCongregations: z.boolean(),
    congregationIds: z.array(z.string()),
    days: z.array(daySchema).min(1, "Informe pelo menos um dia de viagem."),
  })
  .superRefine((values, context) => {
    if (!values.allCongregations && values.congregationIds.length === 0) {
      context.addIssue({
        code: "custom",
        path: ["congregationIds"],
        message: "Marque pelo menos uma congregação. Para todas participarem, ligue a opção acima.",
      });
    }

    const maxDays = getMaxEventDays(values.type);

    // O teto vale para quem acrescenta dia: o congresso criado pelo formato legado não tinha teto, e um
    // de mais de 14 dias continua editável enquanto ninguém acrescenta outro.
    const hasNewDay = values.days.some((day) => !day.id);

    if (hasNewDay && values.days.length > maxDays) {
      context.addIssue({
        code: "custom",
        path: ["days"],
        message:
          values.type === EVENT_TYPES.ASSEMBLY
            ? "A assembleia tem um único dia."
            : `Este tipo de evento tem no máximo ${maxDays} dias.`,
      });
    }

    const seen = new Set<string>();

    values.days.forEach((day, index) => {
      if (!isValidDate(day.date)) return;

      if (seen.has(day.date)) {
        context.addIssue({
          code: "custom",
          path: ["days", index, "date"],
          message: "Já existe um dia nesta data.",
        });
      }

      seen.add(day.date);
    });
  });

/** Os campos que a edição envia. O tamanho do título e do local fica com a API, que devolve a mensagem do campo. */
export const eventFieldChangesSchema = z
  .object({
    title: z.string(),
    venue: z.string(),
    ticketPrice: eventFormSchema.shape.ticketPrice,
    registrationDeadline: eventFormSchema.shape.registrationDeadline,
    paymentDeadline: eventFormSchema.shape.paymentDeadline,
    observations: z.string(),
    allCongregations: z.boolean(),
    congregationIds: z.array(z.string()),
  })
  .partial();

export const eventDayPayloadSchema = daySchema.pick({ date: true, departureTime: true, returnTime: true });

export const eventDayTimesSchema = daySchema.pick({ departureTime: true, returnTime: true }).partial();

export type EventFormValues = z.infer<typeof eventFormSchema>;
export type EventFormDayValues = EventFormValues["days"][number];

export function buildEmptyDay(overrides: Partial<EventFormDayValues> = {}): EventFormDayValues {
  return {
    status: EVENT_DAY_STATUSES.ACTIVE,
    date: "",
    departureTime: DEFAULT_DEPARTURE_TIME,
    returnTime: DEFAULT_RETURN_TIME,
    ...overrides,
  };
}

export function buildCreateDefaultValues(): EventFormValues {
  return {
    type: EVENT_TYPES.ASSEMBLY,
    title: "",
    venue: "",
    ticketPrice: "",
    registrationDeadline: "",
    paymentDeadline: "",
    observations: "",
    allCongregations: true,
    congregationIds: [],
    days: [buildEmptyDay()],
  };
}

/** Os valores que o formulário de edição mostra: o evento como a API o devolveu. */
export function buildEditValues(event: Event): EventFormValues {
  const days = [...(event.days ?? [])]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map<EventFormDayValues>((day) => ({
      id: day.id,
      status: day.status,
      date: day.date.slice(0, 10),
      departureTime: day.departureTime,
      returnTime: day.returnTime,
    }));
  const allCongregations = event.allCongregations ?? true;

  return {
    type: event.type,
    title: event.title,
    venue: event.venue,
    ticketPrice: event.ticketPrice,
    registrationDeadline: toEventCalendarDate(event.registrationDeadline),
    paymentDeadline: toEventCalendarDate(event.paymentDeadline),
    observations: event.observations ?? "",
    allCongregations,
    congregationIds: allCongregations ? [] : [...(event.congregationIds ?? [])].sort((a, b) => a.localeCompare(b)),
    days,
  };
}
