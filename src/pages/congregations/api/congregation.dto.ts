import { z } from "zod";

import { congregationFormSchema } from "../model/congregation-form-schema";

export const createCongregationDtoSchema = congregationFormSchema;

/** A congregação cadastrada sem e-mail pode seguir sem ele, e o campo não é enviado. */
export const updateCongregationDtoSchema = congregationFormSchema.partial({ email: true });

export type CreateCongregationDto = z.infer<typeof createCongregationDtoSchema>;

export type UpdateCongregationDto = z.infer<typeof updateCongregationDtoSchema>;
