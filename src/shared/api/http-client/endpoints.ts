export const endpoints = {
  auth: {
    login: "/auth/login",
    logout: "/auth/logout",
    refresh: "/auth/refresh",
    changePassword: "/auth/change-password",
    passwordChangeContext: "/auth/password-change-context",
    passwordResetRequests: "/auth/password-reset-requests",
    passwordResetVerifications: "/auth/password-reset-verifications",
    passwordResets: "/auth/password-resets",
    circuitSignups: "/auth/circuit-signups",
    circuitSignupConfirmations: "/auth/circuit-signups/confirmations",
  },
  invitations: {
    detail: (token: string) => `/invitations/${encodeURIComponent(token)}` as const,
    acceptances: (token: string) => `/invitations/${encodeURIComponent(token)}/acceptances` as const,
    renewalRequests: (token: string) => `/invitations/${encodeURIComponent(token)}/renewal-requests` as const,
    declines: (token: string) => `/invitations/${encodeURIComponent(token)}/declines` as const,
  },
  circuits: {
    summary: (circuitId: string) => `/circuits/${encodeURIComponent(circuitId)}/summary` as const,
    own: "/circuits/me",
  },
  users: {
    me: "/users/me",
  },
  congregations: {
    list: (circuitId: string) => `/circuits/${encodeURIComponent(circuitId)}/congregations` as const,
    detail: (id: string) => `/congregations/${encodeURIComponent(id)}` as const,
    create: (circuitId: string) => `/circuits/${encodeURIComponent(circuitId)}/congregations` as const,
    update: (id: string) => `/congregations/${encodeURIComponent(id)}` as const,
    delete: (id: string) => `/congregations/${encodeURIComponent(id)}` as const,
  },
  congregationTeam: {
    members: (congregationId: string) => `/congregations/${encodeURIComponent(congregationId)}/team/members` as const,
    detail: (congregationId: string) => `/congregations/${encodeURIComponent(congregationId)}/team` as const,
    promoteAssistant: (congregationId: string) =>
      `/congregations/${encodeURIComponent(congregationId)}/team/assistant` as const,
    resendInvitation: (congregationId: string) =>
      `/congregations/${encodeURIComponent(congregationId)}/team/assistant/invitation/resend` as const,
    revokeInvitation: (congregationId: string) =>
      `/congregations/${encodeURIComponent(congregationId)}/team/assistant/invitation` as const,
    removeAssistant: (congregationId: string) =>
      `/congregations/${encodeURIComponent(congregationId)}/team/assistant` as const,
  },
  events: {
    list: (circuitId: string) => `/circuits/${encodeURIComponent(circuitId)}/events` as const,
    current: (circuitId: string) => `/circuits/${encodeURIComponent(circuitId)}/events/current` as const,
    detail: (id: string) => `/events/${encodeURIComponent(id)}` as const,
    create: (circuitId: string) => `/circuits/${encodeURIComponent(circuitId)}/events` as const,
    update: (id: string) => `/events/${encodeURIComponent(id)}` as const,
    updateStatus: (id: string) => `/events/${encodeURIComponent(id)}/status` as const,
    cancel: (id: string) => `/events/${encodeURIComponent(id)}/cancel` as const,
    delete: (id: string) => `/events/${encodeURIComponent(id)}` as const,
    dashboard: (eventId: string) => `/events/${encodeURIComponent(eventId)}/dashboard` as const,
    overview: (eventId: string) => `/events/${encodeURIComponent(eventId)}/overview` as const,
    financialSummary: (eventId: string) => `/events/${encodeURIComponent(eventId)}/financial-summary` as const,
    congregationStatus: (eventId: string, congregationId: string) =>
      `/events/${encodeURIComponent(eventId)}/congregation-statuses/${encodeURIComponent(congregationId)}` as const,
    congregationStatuses: (eventId: string) => `/events/${encodeURIComponent(eventId)}/congregation-statuses` as const,
  },
  eventDays: {
    list: (eventId: string) => `/events/${encodeURIComponent(eventId)}/days` as const,
    create: (eventId: string) => `/events/${encodeURIComponent(eventId)}/days` as const,
    delete: (id: string) => `/event-days/${encodeURIComponent(id)}` as const,
    detail: (id: string) => `/event-days/${encodeURIComponent(id)}` as const,
    update: (id: string) => `/event-days/${encodeURIComponent(id)}` as const,
    cancel: (id: string) => `/event-days/${encodeURIComponent(id)}/cancel` as const,
  },
  passengers: {
    listByCircuit: (circuitId: string) => `/circuits/${encodeURIComponent(circuitId)}/passengers` as const,
    list: (congregationId: string) => `/congregations/${encodeURIComponent(congregationId)}/passengers` as const,
    search: (congregationId: string) =>
      `/congregations/${encodeURIComponent(congregationId)}/passengers/search` as const,
    detail: (id: string) => `/passengers/${encodeURIComponent(id)}` as const,
    create: (congregationId: string) => `/congregations/${encodeURIComponent(congregationId)}/passengers` as const,
    update: (id: string) => `/passengers/${encodeURIComponent(id)}` as const,
    delete: (id: string) => `/passengers/${encodeURIComponent(id)}` as const,
  },
  eventPassengers: {
    list: (eventId: string) => `/events/${encodeURIComponent(eventId)}/passengers` as const,
    create: (eventId: string) => `/events/${encodeURIComponent(eventId)}/passengers` as const,
    detail: (id: string) => `/event-passengers/${encodeURIComponent(id)}` as const,
    updateDays: (id: string) => `/event-passengers/${encodeURIComponent(id)}/days` as const,
    moveSeat: (id: string, eventDayId: string) =>
      `/event-passengers/${encodeURIComponent(id)}/days/${encodeURIComponent(eventDayId)}/seat` as const,
    delete: (id: string) => `/event-passengers/${encodeURIComponent(id)}` as const,
    export: (circuitId: string, eventId: string, format: "pdf" | "xlsx") =>
      `/circuits/${encodeURIComponent(circuitId)}/events/${encodeURIComponent(eventId)}/passengers/export.${format}` as const,
  },
  buses: {
    create: (eventId: string) => `/events/${encodeURIComponent(eventId)}/buses` as const,
    occupancy: (eventId: string) => `/events/${encodeURIComponent(eventId)}/occupancy` as const,
    passengersWithoutSeat: (eventId: string, eventDayId: string) =>
      `/events/${encodeURIComponent(eventId)}/days/${encodeURIComponent(eventDayId)}/passengers-without-seat` as const,
    passengers: (busId: string) => `/buses/${encodeURIComponent(busId)}/passengers` as const,
  },
  payments: {
    list: (eventPassengerId: string) => `/event-passengers/${encodeURIComponent(eventPassengerId)}/payments` as const,
    create: (eventPassengerId: string) => `/event-passengers/${encodeURIComponent(eventPassengerId)}/payments` as const,
    delete: (id: string) => `/payments/${encodeURIComponent(id)}` as const,
  },
  refunds: {
    summary: (eventId: string) => `/events/${encodeURIComponent(eventId)}/refunds/summary` as const,
    list: (eventId: string) => `/events/${encodeURIComponent(eventId)}/refunds` as const,
    create: (eventId: string) => `/events/${encodeURIComponent(eventId)}/refunds` as const,
    delete: (id: string) => `/refunds/${encodeURIComponent(id)}` as const,
    export: (eventId: string, format: "pdf" | "xlsx") =>
      `/events/${encodeURIComponent(eventId)}/refunds/export?format=${format}` as const,
  },
} as const;
