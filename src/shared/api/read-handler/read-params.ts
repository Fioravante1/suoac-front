import { z } from "zod";

/** Identificador vindo do navegador: só o formato de UUID chega ao caminho da API. */
export const readIdSchema = z.guid();

export const readPageSchema = z.coerce.number().int().min(1).max(100_000);

/** Texto de busca, que vai para a API como parâmetro, nunca no caminho. */
export const readSearchSchema = z.string().max(200).default("");
