import type { Metadata, Viewport } from "next";

export const appMetadata: Metadata = {
  title: "SUOAC",
  description: "Sistema Unificado de Ônibus para Assembleias e Congressos.",
  applicationName: "SUOAC",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SUOAC",
  },
};

export const appViewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0d2b45" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1a29" },
  ],
};
