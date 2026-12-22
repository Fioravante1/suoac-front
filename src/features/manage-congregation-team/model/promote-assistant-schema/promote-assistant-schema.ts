import { z } from "zod";

import { isCompletePhone, phoneDigits } from "@/shared/lib";

export const promoteAssistantSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe o nome completo (mínimo 2 caracteres).")
    .max(150, "O nome deve ter no máximo 150 caracteres."),
  email: z.string().trim().email("Informe um e-mail válido."),
  phone: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (value) => {
        if (!value || value.trim().length === 0) return true;
        return isCompletePhone(value);
      },
      { message: "Informe um telefone válido com DDD (10 ou 11 dígitos)." },
    ),
});

export type PromoteAssistantFormValues = z.infer<typeof promoteAssistantSchema>;

export interface PromoteAssistantPayload {
  name: string;
  email: string;
  phone?: string;
}

export function toPromoteAssistantPayload(values: PromoteAssistantFormValues): PromoteAssistantPayload {
  const payload: PromoteAssistantPayload = {
    name: values.name.trim(),
    email: values.email.trim().toLowerCase(),
  };

  const digits = values.phone ? phoneDigits(values.phone) : "";
  if (digits.length > 0) {
    payload.phone = digits;
  }

  return payload;
}
