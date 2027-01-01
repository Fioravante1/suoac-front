import { z } from "zod";

/** Ônibus por dia em cada envio, não o total do dia. Repetido na API (`MAX_BUSES_PER_DAY_BATCH`). */
export const BUSES_PER_DAY = {
  MIN: 1,
  MAX: 50,
} as const;

/** Tamanho do nome da empresa. Repetido na API (`BUS_LABEL_MAX_LENGTH`). */
export const BUS_LABEL_MAX_LENGTH = 100;

export const ADD_BUSES_ERRORS = {
  DAY_REQUIRED: "Escolha ao menos um dia.",
  QUANTITY_OUT_OF_RANGE: `De ${BUSES_PER_DAY.MIN} a ${BUSES_PER_DAY.MAX} ônibus por dia de cada vez.`,
  LABEL_TOO_LONG: `Use até ${BUS_LABEL_MAX_LENGTH} caracteres.`,
  /** O cadastro pode ter sido gravado antes de a resposta se perder, e repetir criaria ônibus a mais. */
  UNCONFIRMED: "Não foi possível confirmar o cadastro. Confira os ônibus de cada dia antes de tentar de novo.",
} as const;

export const addBusesSchema = z.object({
  eventDayIds: z.array(z.string()).min(1, ADD_BUSES_ERRORS.DAY_REQUIRED),
  quantity: z.number().int().min(BUSES_PER_DAY.MIN).max(BUSES_PER_DAY.MAX),
  label: z.string().trim().max(BUS_LABEL_MAX_LENGTH, ADD_BUSES_ERRORS.LABEL_TOO_LONG),
});

/** Cabe num envio, que tem limite por dia. */
export function isValidQuantity(quantity: number): boolean {
  return quantity >= BUSES_PER_DAY.MIN && quantity <= BUSES_PER_DAY.MAX;
}

export type AddBusesFormValues = z.infer<typeof addBusesSchema>;

/** O corpo que a ação aceita: o do formulário, com o nome da empresa opcional. */
export const addBusesPayloadSchema = addBusesSchema.partial({ label: true });

export type AddBusesPayload = z.infer<typeof addBusesPayloadSchema>;

/** O campo opcional vazio fica fora do envio. */
export function toAddBusesPayload({ eventDayIds, quantity, label }: AddBusesFormValues): AddBusesPayload {
  const trimmedLabel = label.trim();

  return { eventDayIds, quantity, ...(trimmedLabel && { label: trimmedLabel }) };
}
