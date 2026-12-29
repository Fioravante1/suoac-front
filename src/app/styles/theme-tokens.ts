/**
 * Cores do painel de apresentacao da tela de entrada.
 *
 * Sao as mesmas nos dois temas: o painel e navy com texto branco por decisao de
 * marca, nao por ser uma superficie clara do app. Ficam num objeto proprio
 * justamente para serem espalhadas nos dois temas sem duplicar valor — duplicar
 * seria convidar os dois lados a divergirem.
 */
const brandPanelColors = {
  brandPanel: "#0D2B45",
  brandPanelPattern: "rgb(255 255 255 / 0.06)",
  brandPanelTextMuted: "rgb(255 255 255 / 0.68)",
  brandPanelTextSubtle: "rgb(255 255 255 / 0.55)",
  brandPanelAccent: "#7FCFB4",
  brandPanelHighlight: "#4FB393",
  brandPanelHighlightGlow: "rgb(79 179 147 / 0.15)",
  brandPanelOnHighlight: "#0A1A29",
  brandPanelTile: "rgb(255 255 255 / 0.06)",
  brandPanelTileBorder: "rgb(255 255 255 / 0.12)",
  brandPanelTicket: "rgb(255 255 255 / 0.05)",
  brandPanelTicketRing: "rgb(255 255 255 / 0.1)",
  brandPanelTicketDivider: "rgb(255 255 255 / 0.16)",
  brandPanelTicketBand: "rgb(0 0 0 / 0.12)",
  brandPanelTextFaint: "rgb(255 255 255 / 0.5)",
  brandPanelAttention: "#F2C14B",
  brandPanelAttentionSoft: "rgb(242 193 75 / 0.15)",
  brandPanelAttentionRing: "rgb(242 193 75 / 0.35)",
  brandPanelAttentionPulse: "rgb(242 193 75 / 0.55)",
  brandPanelCritical: "#F4A3A3",
  brandPanelCriticalSoft: "rgb(240 114 114 / 0.18)",
  brandPanelCriticalRing: "rgb(240 114 114 / 0.35)",
  brandPanelTextSecondary: "rgb(255 255 255 / 0.6)",
} as const;

/**
 * Controles sobre o navy do painel (faixa do evento e topo do celular). Branco
 * translucido nos dois temas, pelo mesmo motivo de `brandPanelColors`.
 */
const onNavyColors = {
  onNavyStatusCancelled: "#F58A8A",
  onNavyStatusCancelledSoft: "rgb(240 114 114 / 0.18)",
  onNavyStatusDraftDot: "#9AA8A3",
  onNavyStatusDraftText: "rgb(255 255 255 / 0.8)",
  onNavyControl: "rgb(255 255 255 / 0.06)",
  onNavyControlHover: "rgb(255 255 255 / 0.12)",
  onNavyControlActive: "rgb(255 255 255 / 0.14)",
  onNavyBorder: "rgb(255 255 255 / 0.14)",
  onNavyTextMuted: "rgb(255 255 255 / 0.6)",
  onNavyStatusNeutral: "rgb(255 255 255 / 0.4)",
  onNavyTextSoft: "rgb(255 255 255 / 0.66)",
  onNavyDivider: "rgb(255 255 255 / 0.15)",
  onNavyIconHover: "rgb(255 255 255 / 0.1)",
  onNavyAvatar: "#E6F4EF",
  onNavyAvatarText: "#174E40",
  onNavyChip: "rgb(255 255 255 / 0.07)",
  onNavyTile: "rgb(255 255 255 / 0.08)",
  onNavyTint: "rgb(255 255 255 / 0.1)",
  onNavyRule: "rgb(255 255 255 / 0.1)",
  onNavyPanel: "rgb(255 255 255 / 0.05)",
  onNavyPanelBorder: "rgb(255 255 255 / 0.08)",
  onNavyTrack: "rgb(255 255 255 / 0.14)",
  onNavyMarker: "rgb(255 255 255 / 0.28)",
  onNavyOutline: "rgb(255 255 255 / 0.22)",
  onNavyTextEmphasis: "rgb(255 255 255 / 0.88)",
  onNavyTextQuiet: "rgb(255 255 255 / 0.75)",
  onNavyTextFaint: "rgb(255 255 255 / 0.55)",
  onNavyStatusOpen: "#4FB393",
  onNavyStatusOpenText: "#7FCFB4",
  onNavyStatusOpenSoft: "rgb(79 179 147 / 0.16)",
  onNavyStatusOpenPulse: "rgb(79 179 147 / 0.55)",
  onNavyStatusClosed: "#F2C14B",
  onNavyStatusClosedSoft: "rgb(242 193 75 / 0.16)",
  onNavyStatusFinished: "#82A9FF",
  onNavyAction: "#E6F4EF",
  onNavyActionText: "#174E40",
  onNavyActionHover: "#FFFFFF",
} as const;

export const themeTokens = {
  color: {
    ...brandPanelColors,
    ...onNavyColors,
    primary: "#1F6E5A",
    primaryDark: "#174E40",
    primaryLight: "#E6F4EF",
    onPrimary: "#FFFFFF",
    onSuccess: "#FFFFFF",
    onCritical: "#FFFFFF",
    info: "#2F6FED",
    success: "#2E9E5B",
    attention: "#F5B700",
    attentionText: "#8A6D00",
    critical: "#D64545",
    criticalDark: "#B53232",
    background: "#F7F9F8",
    surface: "#FFFFFF",
    surfaceMuted: "#F1F5F3",
    border: "#E3E8E6",
    borderStrong: "#CFD8D4",
    textPrimary: "#1E1F24",
    textSecondary: "#667085",
    textInverse: "#FFFFFF",
    navy: "#0D2B45",
    sidebar: "#0D2B45",
    infoSoft: "#E8F0FF",
    successSoft: "#E7F6EE",
    attentionSoft: "#FFF4CF",
    criticalSoft: "#FDECEC",
    neutralSoft: "#F1F3F3",
    glass: "rgb(255 255 255 / 0.78)",
    scrim: "rgb(16 24 40 / 0.45)",
    modalScrim: "rgb(10 26 41 / 0.55)",
    sheetScrim: "rgb(10 26 41 / 0.45)",
    overlay: "rgb(247 249 248 / 0.72)",
  },
  event: {
    open: "#1F6E5A",
    closed: "#F5B700",
    finished: "#0D2B45",
    draft: "#667085",
  },
  payment: {
    paid: "#2E9E5B",
    partial: "#F5B700",
    pending: "#D64545",
    exempt: "#2F6FED",
  },
  typography: {
    fontFamily:
      'var(--font-geist-sans), Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontSize: {
      caption: "0.75rem",
      label: "0.8125rem",
      small: "0.875rem",
      body: "1rem",
      item: "0.9375rem",
      lead: "1.0625rem",
      h3: "1.25rem",
      h2: "1.5rem",
      h1: "2rem",
      display: "2.5rem",
      overlineSm: "0.625rem",
      overline: "0.6875rem",
      dayTileSm: "1.1875rem",
      dayTile: "1.375rem",
      eventTitle: "2.25rem",
      stat: "1.875rem",
      metric: "4rem",
    },
    lineHeight: {
      tight: "1.2",
      heading: "1.25",
      body: "1.5",
    },
    fontWeight: {
      regular: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
  },
  space: {
    1: "0.25rem",
    2: "0.5rem",
    3: "0.75rem",
    4: "1rem",
    5: "1.25rem",
    6: "1.5rem",
    8: "2rem",
    10: "2.5rem",
    12: "3rem",
  },
  radius: {
    xs: "6px",
    sm: "8px",
    item: "10px",
    md: "12px",
    lg: "16px",
    xl: "20px",
    pill: "999px",
    control: "14px",
    modal: "22px",
    sheet: "24px",
    brandMark: "9px",
    accountMenu: "18px",
    pager: "9px",
  },
  shadow: {
    xs: "0 1px 2px rgb(16 24 40 / 0.06)",
    sm: "0 8px 24px rgb(31 110 90 / 0.08)",
    md: "0 16px 40px rgb(31 110 90 / 0.12)",
    lg: "0 12px 28px rgb(16 24 40 / 0.18), 0 2px 6px rgb(16 24 40 / 0.12)",
    dropdown: "0 24px 60px rgb(13 43 69 / 0.28)",
    menu: "0 18px 40px rgb(13 43 69 / 0.2)",
    modal: "0 40px 100px rgb(10 26 41 / 0.45)",
    sheet: "0 -10px 40px rgb(10 26 41 / 0.25)",
    modalWide: "0 30px 80px rgb(10 26 41 / 0.35)",
    buttonPrimary: "0 6px 16px rgb(31 110 90 / 0.25)",
    buttonPrimaryStrong: "0 10px 24px rgb(31 110 90 / 0.28)",
    floatingNav: "0 12px 32px rgb(13 43 69 / 0.16)",
    fab: "0 10px 24px rgb(31 110 90 / 0.35)",
    segment: "0 1px 3px rgb(16 24 40 / 0.12)",
    bus: "0 6px 14px rgb(16 24 40 / 0.06)",
    busBoarding: "0 24px 40px rgb(13 43 69 / 0.1)",
    focusRing: "0 0 0 4px var(--suoac-color-primary-light)",
  },
  overlay: {
    blur: "4px",
  },
  motion: {
    duration: {
      fast: "180ms",
      base: "200ms",
      medium: "300ms",
      slow: "400ms",
    },
    ease: {
      standard: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      overshoot: "cubic-bezier(0.3, 1.5, 0.5, 1)",
    },
    stagger: {
      step: "25ms",
      max: "400ms",
    },
  },
  zIndex: {
    dropdown: 50,
    modal: 100,
    modalDropdown: 110,
    toast: 120,
    overlay: 200,
  },
  layout: {
    mobileNavHeight: "4.5rem",
    sidebarWidth: "17rem",
    contentMaxWidth: "75rem",
    compactMaxWidth: "27.5rem",
  },
  breakpoint: {
    tablet: "47.5rem",
    desktop: "64rem",
    desktopWide: "75rem",
    panelDesktop: "80rem",
  },
  component: {
    buttonHeight: "2.75rem",
    buttonHeightSm: "2.25rem",
    buttonHeightMd: "3rem",
    buttonHeightLg: "3.375rem",
    inputHeight: "3rem",
    inputHeightLg: "3.125rem",
    cardPadding: "1.5rem",
    stripControlHeight: "2.375rem",
    menuItemHeight: "2.5rem",
    sheetItemHeight: "3.5rem",
    stripHeight: "4.25rem",
    stripIconButtonSize: "2.5rem",
    brandMarkSize: "2.125rem",
    eventPillHeight: "1.625rem",
    eventChipHeight: "1.875rem",
    eventActionHeight: "2.625rem",
    eventTabHeight: "3.25rem",
    stageMarkerSize: "1.375rem",
    avatarSize: "2.25rem",
    avatarSizeLg: "2.75rem",
    mobileHeaderHeight: "4rem",
    stackedBarHeight: "3rem",
    bottomNavItemHeight: "3.25rem",
    fabSize: "3.625rem",
    floatingNavMaxWidth: "35rem",
  },
} as const;

export type ThemeTokens = typeof themeTokens;

/**
 * Valores que mudam entre tema claro e escuro.
 *
 * O tema escuro altera apenas cores e sombras — tipografia, espacamento, raio e
 * z-index sao os mesmos nos dois temas, e por isso nao se repetem aqui.
 *
 * Os tipos abaixo exigem a lista COMPLETA de cores e sombras: esquecer um token
 * ao adicionar outro quebra a compilacao em vez de produzir, em producao, um
 * elemento pintado com a cor do tema claro sobre fundo escuro.
 */
type ThemeColorTokens = Record<keyof ThemeTokens["color"], string>;
type ThemeShadowTokens = Record<keyof ThemeTokens["shadow"], string>;
type ThemeStateTokens<Group extends "event" | "payment"> = Record<keyof ThemeTokens[Group], string>;

export interface ThemeVariant {
  color: ThemeColorTokens;
  event: ThemeStateTokens<"event">;
  payment: ThemeStateTokens<"payment">;
  shadow: ThemeShadowTokens;
}

export const darkThemeTokens: ThemeVariant = {
  color: {
    // Identicas ao tema claro, de proposito — ver `brandPanelColors` e `onNavyColors`.
    ...brandPanelColors,
    ...onNavyColors,
    primary: "#4FB393",
    primaryDark: "#7FCFB4",
    primaryLight: "#183229",
    onPrimary: "#0E1413",
    onSuccess: "#0E1413",
    onCritical: "#0E1413",
    info: "#82A9FF",
    success: "#4CC07C",
    attention: "#F2C14B",
    attentionText: "#F2C14B",
    critical: "#F07272",
    criticalDark: "#F49A9A",
    background: "#0E1413",
    surface: "#151D1B",
    surfaceMuted: "#1C2623",
    border: "#25312E",
    borderStrong: "#34433F",
    textPrimary: "#E9EFED",
    textSecondary: "#9AA8A3",
    // Branco nos dois temas: usado sobre navy e sobre a cor primaria do tema claro.
    textInverse: "#FFFFFF",
    navy: "#0A1A29",
    sidebar: "#0A1A29",
    infoSoft: "#18233D",
    successSoft: "#163121",
    attentionSoft: "#342B10",
    criticalSoft: "#3A1D1D",
    neutralSoft: "#1C2623",
    // 0.92, e nao o 0.78 do handoff: as barras de vidro passam sobre telas v1 claras (SUC-115).
    glass: "rgb(21 29 27 / 0.92)",
    scrim: "rgb(0 0 0 / 0.6)",
    // O handoff define um unico scrim de modal, igual nos dois temas.
    modalScrim: "rgb(10 26 41 / 0.55)",
    // Idem para o scrim do sheet.
    sheetScrim: "rgb(10 26 41 / 0.45)",
    overlay: "rgb(14 20 19 / 0.72)",
  },
  event: {
    open: "#4FB393",
    closed: "#F2C14B",
    finished: "#0A1A29",
    draft: "#9AA8A3",
  },
  payment: {
    paid: "#4CC07C",
    partial: "#F2C14B",
    pending: "#F07272",
    exempt: "#82A9FF",
  },
  shadow: {
    xs: "0 1px 2px rgb(0 0 0 / 0.3)",
    sm: "0 8px 24px rgb(0 0 0 / 0.25)",
    md: "0 16px 40px rgb(0 0 0 / 0.35)",
    lg: "0 12px 28px rgb(0 0 0 / 0.5), 0 2px 6px rgb(0 0 0 / 0.4)",
    dropdown: "0 24px 60px rgb(0 0 0 / 0.5)",
    menu: "0 18px 40px rgb(0 0 0 / 0.45)",
    modal: "0 40px 100px rgb(0 0 0 / 0.6)",
    sheet: "0 -10px 40px rgb(0 0 0 / 0.45)",
    modalWide: "0 30px 80px rgb(0 0 0 / 0.55)",
    buttonPrimary: "0 6px 16px rgb(0 0 0 / 0.35)",
    buttonPrimaryStrong: "0 10px 24px rgb(0 0 0 / 0.4)",
    floatingNav: "0 12px 32px rgb(0 0 0 / 0.45)",
    fab: "0 10px 24px rgb(0 0 0 / 0.45)",
    segment: "0 1px 3px rgb(0 0 0 / 0.4)",
    bus: "0 6px 14px rgb(0 0 0 / 0.3)",
    busBoarding: "0 24px 40px rgb(0 0 0 / 0.35)",
    // Mesma declaracao do tema claro: a cor vem de um token que ja muda.
    focusRing: "0 0 0 4px var(--suoac-color-primary-light)",
  },
};

/**
 * Tokens do tema claro no mesmo formato de `darkThemeTokens`, para quem precisa
 * comparar ou iterar os dois temas lado a lado.
 */
export const lightThemeTokens: ThemeVariant = {
  color: themeTokens.color,
  event: themeTokens.event,
  payment: themeTokens.payment,
  shadow: themeTokens.shadow,
};
