export const queryKeys = {
  all: ["suoac"] as const,
  auth: {
    // O contexto e da sessao de quem pede; o id na chave impede que outra conta, no mesmo navegador, leia o da anterior.
    passwordChangeContext: (userId: string) => ["suoac", "auth", "password-change-context", userId] as const,
  },
  users: {
    // O perfil e da sessao atual; o id na chave evita reaproveitar dados de outra conta no mesmo navegador.
    me: (userId: string) => ["suoac", "users", "me", userId] as const,
  },
  circuits: {
    summary: (circuitId: string) => ["suoac", "circuits", "summary", circuitId] as const,
    all: ["suoac", "circuits"] as const,
    // O circuito vem da sessão; o id na chave impede que outra conta, no mesmo navegador, leia o cache da anterior.
    own: (circuitId: string) => ["suoac", "circuits", "own", circuitId] as const,
  },
  congregations: {
    all: ["suoac", "congregations"] as const,
    list: (circuitId: string, page: number) => ["suoac", "congregations", "list", circuitId, page] as const,
    select: (circuitId: string) => ["suoac", "congregations", "select", circuitId] as const,
    detail: (id: string) => ["suoac", "congregations", "detail", id] as const,
    eventStatus: (eventId: string, congregationId: string) =>
      ["suoac", "congregations", "event-status", eventId, congregationId] as const,
    eventStatuses: (eventId: string) => ["suoac", "congregations", "event-statuses", eventId] as const,
  },
  congregationTeam: {
    all: ["suoac", "congregation-team"] as const,
    detail: (congregationId: string) => ["suoac", "congregation-team", "detail", congregationId] as const,
    members: (congregationId: string) => ["suoac", "congregation-team", "members", congregationId] as const,
  },
  events: {
    all: ["suoac", "events"] as const,
    list: (circuitId: string, page: number) => ["suoac", "events", "list", circuitId, page] as const,
    select: (circuitId: string) => ["suoac", "events", "select", circuitId] as const,
    detail: (id: string) => ["suoac", "events", "detail", id] as const,
    activeByCircuit: (circuitId: string) => ["suoac", "events", "active", circuitId] as const,
    selected: (circuitId: string) => ["suoac", "events", "selected", circuitId] as const,
  },
  eventDays: {
    all: ["suoac", "event-days"] as const,
    list: (eventId: string) => ["suoac", "event-days", "list", eventId] as const,
    detail: (id: string) => ["suoac", "event-days", "detail", id] as const,
  },
  passengers: {
    all: ["suoac", "passengers"] as const,
    list: (congregationId: string, page: number, search: string) =>
      ["suoac", "passengers", "list", congregationId, page, search] as const,
    listByCircuit: (circuitId: string, page: number, search: string, congregationId: string) =>
      ["suoac", "passengers", "listByCircuit", circuitId, page, search, congregationId] as const,
    detail: (id: string) => ["suoac", "passengers", "detail", id] as const,
  },
  eventPassengers: {
    all: ["suoac", "event-passengers"] as const,
    list: (eventId: string, page: number) => ["suoac", "event-passengers", "list", eventId, page] as const,
    financialList: (eventId: string, page: number, paymentStatus: string = "ALL") =>
      ["suoac", "event-passengers", "financial-list", eventId, page, paymentStatus] as const,
    detail: (id: string) => ["suoac", "event-passengers", "detail", id] as const,
  },
  buses: {
    all: ["suoac", "buses"] as const,
    occupancy: (eventId: string) => ["suoac", "buses", "occupancy", eventId] as const,
    withoutSeat: (eventId: string, eventDayId: string, page: number) =>
      ["suoac", "buses", "without-seat", eventId, eventDayId, page] as const,
    passengers: (busId: string) => ["suoac", "buses", "passengers", busId] as const,
  },
  payments: {
    all: ["suoac", "payments"] as const,
    list: (eventPassengerId: string) => ["suoac", "payments", "list", eventPassengerId] as const,
  },
  refunds: {
    all: ["suoac", "refunds"] as const,
    summary: (eventId: string) => ["suoac", "refunds", "summary", eventId] as const,
    list: (eventId: string, congregationId?: string) =>
      ["suoac", "refunds", "list", eventId, congregationId ?? "all"] as const,
  },
  dashboard: {
    all: ["suoac", "dashboard"] as const,
    byEvent: (eventId: string, congregationId?: string) =>
      ["suoac", "dashboard", "byEvent", eventId, congregationId] as const,
    // Os totais do painel novo, em chave própria: `byEvent` guarda a resposta inteira da tela v1.
    stats: (eventId: string) => ["suoac", "dashboard", "stats", eventId] as const,
    overview: (eventId: string) => ["suoac", "dashboard", "overview", eventId] as const,
    congregation: (eventId: string, congregationId: string) =>
      ["suoac", "dashboard", "congregation", eventId, congregationId] as const,
    // Sob o painel, e não sob os inscritos: toda escrita que muda a lista já invalida o painel.
    congregationPassengers: (eventId: string, congregationId: string) =>
      ["suoac", "dashboard", "congregation-passengers", eventId, congregationId] as const,
  },
  financialSummary: {
    all: ["suoac", "financial-summary"] as const,
    byEvent: (eventId: string) => ["suoac", "financial-summary", "byEvent", eventId] as const,
  },
};
