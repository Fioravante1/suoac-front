export const routes = {
  home: "/",
  login: "/login",
  privacy: "/privacidade",
  // Página e conteúdo pendentes no SUC-63; destino do aceite no autocadastro.
  terms: "/termos",
  help: "/ajuda",
  changePassword: "/change-password",
  resetPassword: "/reset-password",
  acceptInvitation: "/accept-invitation",
  team: "/team",
  dashboard: "/dashboard",
  events: "/events",
  eventDetail: (id: string) => `/events/${id}`,
  // Os inscritos do evento, na seção do detalhe. É o destino dos atalhos "ver inscritos" do painel
  // novo até a Fatia 4 (SUC-8) trazer a tela nova. A aba Passageiros abre o detalhe pelo topo.
  eventEnrollments: (id: string) => `/events/${id}#inscricoes`,
  congregations: "/congregations",
  passengers: "/passengers",
  financial: "/financial",
  // Abas do painel novo que ainda esperam a fatia delas: Ônibus (Fatia 7) e Listas (Fatia 8).
  buses: "/buses",
  lists: "/lists",
  // A tela Mais da navegacao do celular e do tablet: conta, atalhos do evento, tema e sair (SUC-110).
  more: "/more",
  settings: "/settings",
} as const;
