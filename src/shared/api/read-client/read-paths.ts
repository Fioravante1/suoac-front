type QueryValue = string | number | undefined;

/** Monta o caminho com cada identificador codificado: nenhum valor consegue trocar de segmento. */
function path(strings: TemplateStringsArray, ...ids: string[]): string {
  return strings.reduce((result, text, index) => `${result}${encodeURIComponent(ids[index - 1])}${text}`);
}

/** Parâmetro ausente ou vazio fica de fora do endereço. */
function withQuery(pathname: string, query: Record<string, QueryValue>): string {
  const entries = Object.entries(query).filter(([, value]) => value !== undefined && value !== "");

  if (entries.length === 0) return pathname;

  return `${pathname}?${new URLSearchParams(entries.map(([key, value]) => [key, String(value)]))}`;
}

/**
 * Endereços das leituras do próprio front (`app/api/**`), usados no `queryFn` com `fetchRead`. Não confundir
 * com `endpoints`, que são os da API do back e só existem no servidor.
 */
export const readPaths = {
  auth: {
    passwordChangeContext: "/api/auth/password-change-context",
    renewal: "/api/auth/renewal",
  },
  users: {
    me: "/api/users/me",
  },
  circuits: {
    own: "/api/circuits/me",
    summary: (circuitId: string) => path`/api/circuits/${circuitId}/summary`,
    congregations: (circuitId: string, page: number) =>
      withQuery(path`/api/circuits/${circuitId}/congregations`, { page }),
    selectableCongregations: (circuitId: string) => path`/api/circuits/${circuitId}/congregations/selectable`,
    selectableEvents: (circuitId: string) => path`/api/circuits/${circuitId}/events/selectable`,
    passengers: (circuitId: string, query: { page: number; search: string; congregationId: string }) =>
      withQuery(path`/api/circuits/${circuitId}/passengers`, { ...query, search: query.search.trim() }),
  },
  congregations: {
    detail: (id: string) => path`/api/congregations/${id}`,
    passengers: (congregationId: string, query: { page: number; search: string }) =>
      withQuery(path`/api/congregations/${congregationId}/passengers`, { ...query, search: query.search.trim() }),
    teamMembers: (congregationId: string) => path`/api/congregations/${congregationId}/team/members`,
  },
  events: {
    selected: "/api/events/selected",
    detail: (id: string) => path`/api/events/${id}`,
    stats: (eventId: string) => path`/api/events/${eventId}/stats`,
    overview: (eventId: string) => path`/api/events/${eventId}/overview`,
    occupancy: (eventId: string) => path`/api/events/${eventId}/occupancy`,
    financialSummary: (eventId: string) => path`/api/events/${eventId}/financial-summary`,
    passengers: (eventId: string, page: number) => withQuery(path`/api/events/${eventId}/passengers`, { page }),
    passengersWithoutSeat: (eventId: string, eventDayId: string, page: number) =>
      withQuery(path`/api/events/${eventId}/days/${eventDayId}/passengers-without-seat`, { page }),
    refunds: (eventId: string, congregationId?: string) =>
      withQuery(path`/api/events/${eventId}/refunds`, { congregationId }),
    refundsSummary: (eventId: string) => path`/api/events/${eventId}/refunds/summary`,
    congregationStatuses: (eventId: string) => path`/api/events/${eventId}/congregation-statuses`,
    congregationStatus: (eventId: string, congregationId: string) =>
      path`/api/events/${eventId}/congregation-statuses/${congregationId}`,
    congregationDashboard: (eventId: string, congregationId: string) =>
      path`/api/events/${eventId}/congregations/${congregationId}/dashboard`,
    congregationPassengers: (eventId: string, congregationId: string) =>
      path`/api/events/${eventId}/congregations/${congregationId}/passengers`,
  },
  eventPassengers: {
    detail: (id: string) => path`/api/event-passengers/${id}`,
    payments: (eventPassengerId: string) => path`/api/event-passengers/${eventPassengerId}/payments`,
  },
  buses: {
    passengers: (busId: string) => path`/api/buses/${busId}/passengers`,
  },
} as const;
