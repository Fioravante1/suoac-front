import type { MetadataRoute } from "next";

/**
 * Web App Manifest do SUOAC (SUC-84).
 *
 * `start_url: "/dashboard"` abre direto no painel quando há sessão válida e
 * redireciona para `/login` via `routeGuard` quando não há.
 */
export function buildAppManifest(): MetadataRoute.Manifest {
  return {
    name: "SUOAC",
    short_name: "SUOAC",
    description: "Sistema Unificado de Ônibus para Assembleias e Congressos.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    lang: "pt-BR",
    background_color: "#0d2b45",
    theme_color: "#0d2b45",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
