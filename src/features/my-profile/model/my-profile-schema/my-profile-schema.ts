import { z } from "zod";

import type { UserProfile } from "@/entities/user";
import { formatPhone, isCompletePhone, phoneDigits } from "@/shared/lib";

/** Limites de nome compartilhados com o backend (`PERSON_NAME_LENGTH`). */
export const MY_PROFILE_NAME_LENGTH = {
  MIN: 2,
  MAX: 150,
} as const;

export const MY_PROFILE_ERRORS = {
  NAME_REQUIRED: "Informe seu nome.",
  NAME_TOO_SHORT: "O nome deve ter pelo menos 2 caracteres.",
  NAME_TOO_LONG: "O nome pode ter até 150 caracteres.",
  PHONE_INVALID: "Informe o DDD e o número completo, com 8 ou 9 dígitos.",
} as const;

export const myProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, MY_PROFILE_ERRORS.NAME_REQUIRED)
    .min(MY_PROFILE_NAME_LENGTH.MIN, MY_PROFILE_ERRORS.NAME_TOO_SHORT)
    .max(MY_PROFILE_NAME_LENGTH.MAX, MY_PROFILE_ERRORS.NAME_TOO_LONG),
  phone: z.string().refine((value) => {
    const digits = phoneDigits(value);
    return digits.length === 0 || isCompletePhone(value);
  }, MY_PROFILE_ERRORS.PHONE_INVALID),
});

export type MyProfileFormValues = z.infer<typeof myProfileSchema>;

/** Valores iniciais do formulário a partir do perfil devolvido pela API. */
export function toProfileFormValues(profile: Pick<UserProfile, "name" | "phone">): MyProfileFormValues {
  return {
    name: profile.name,
    phone: profile.phone ? formatPhone(profile.phone) : "",
  };
}

/** Indica se houve mudança efetiva em relação aos valores salvos na API. */
export function hasProfileChanges(draft: MyProfileFormValues, saved: Pick<UserProfile, "name" | "phone">): boolean {
  const nameChanged = draft.name.trim() !== saved.name.trim();
  const phoneChanged = phoneDigits(draft.phone) !== (saved.phone ?? "");

  return nameChanged || phoneChanged;
}
