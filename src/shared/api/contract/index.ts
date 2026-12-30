import type { components } from "./api-schema";

/** Os formatos de corpo da API, gerados do OpenAPI do back. O DTO deriva daqui e nunca e escrito a mao. */
export type ApiSchemas = components["schemas"];

type MissingKeys<Model, Dto> = Exclude<keyof Model, keyof Dto>;

/**
 * O DTO, com a garantia de que ele serve ao model: a API tem todos os campos do model, com tipo compativel.
 *
 * Campo que some da API, que passa a vir `null` ou que ganha um valor desconhecido quebra o typecheck na linha
 * do DTO, inclusive quando o campo e opcional no model.
 */
export type DtoFor<
  Model,
  Dto extends Model & ([MissingKeys<Model, Dto>] extends [never] ? unknown : Record<MissingKeys<Model, Dto>, unknown>),
> = Dto;
