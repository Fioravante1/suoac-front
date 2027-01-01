/** Um campo recusado, quando a API recusa mais de um de uma vez (`fields` do corpo do erro). */
export interface ActionFieldFailure {
  field: string;
  message: string;
}

/** A falha de uma Server Action: a mensagem para a pessoa e o `code` para a tela decidir. */
export interface ActionFailure {
  success: false;
  error: string;
  /** Codigo de maquina: o `code` da API, ou o de sessao expirada, troca de senha e API sem resposta. */
  code?: string;
  /** Status HTTP da recusa. So vem, como `field` e `fields`, na acao que pede `withFieldErrors`. */
  status?: number;
  /** Campo que a API apontou. */
  field?: string;
  /** Todos os campos recusados, quando a API manda mais de um; `field` e o primeiro. */
  fields?: ActionFieldFailure[];
}

export type ActionResult<T = void> = { success: true; data: T } | ActionFailure;

export interface PaginatedMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginatedMeta;
}
