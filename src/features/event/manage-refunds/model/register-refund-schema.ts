import { z } from "zod";

import { formatCurrency, getTodayDateString } from "@/shared/lib";

const CALENDAR_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function createRegisterRefundSchema(maxAmount?: number) {
  const baseSchema = z
    .object({
      amount: z
        .number({ message: "Informe um valor válido." })
        .positive("O valor deve ser maior que zero.")
        .multipleOf(0.01, "O valor deve ter no máximo 2 casas decimais."),
      refundedAt: z
        .string()
        .min(1, "Informe a data da devolução.")
        .regex(CALENDAR_DATE_REGEX, "Informe uma data válida.")
        .refine((value) => value <= getTodayDateString(), {
          message: "A data da devolução não pode ser futura.",
        }),
      observations: z
        .string()
        .max(1000, "Observações devem ter no máximo 1000 caracteres.")
        .optional()
        .or(z.literal("")),
    })
    .refine(
      (data) => {
        if (maxAmount === undefined || maxAmount <= 0) return true;
        return data.amount <= maxAmount;
      },
      {
        message:
          maxAmount !== undefined
            ? `O valor não pode exceder o saldo pendente de ${formatCurrency(maxAmount)}.`
            : "Valor excede o saldo pendente.",
        path: ["amount"],
      },
    );

  return baseSchema;
}

export const registerRefundSchema = createRegisterRefundSchema();

export type RegisterRefundFormValues = z.infer<typeof registerRefundSchema>;

export interface CreateRefundPayload {
  congregationId: string;
  amount: number;
  refundedAt: string;
  observations?: string;
}

export function toCreateRefundPayload(congregationId: string, values: RegisterRefundFormValues): CreateRefundPayload {
  const today = getTodayDateString();
  // Para o dia atual, usa o instante real (evita data "futura" no servidor em fusos UTC+);
  // para datas passadas, fixa meio-dia UTC para preservar o dia de calendário em qualquer fuso.
  const refundedAt = values.refundedAt === today ? new Date().toISOString() : `${values.refundedAt}T12:00:00.000Z`;

  const payload: CreateRefundPayload = {
    congregationId,
    amount: values.amount,
    refundedAt,
  };

  const trimmed = values.observations?.trim();
  if (trimmed) {
    payload.observations = trimmed;
  }

  return payload;
}
