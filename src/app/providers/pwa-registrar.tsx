"use client";

import { useEffect } from "react";

const SERVICE_WORKER_URL = "/sw.js";

/**
 * Registra o Service Worker do PWA em produção (SUC-84).
 *
 * Em `development`, o registro é omitido para não interferir no HMR do Next.js.
 * Falhas de registro (ex.: janela anônima ou navegador restrito) são ignoradas:
 * o app continua funcionando normalmente como web comum.
 */
export function PwaRegistrar() {
  useEffect(() => {
    if (process.env.NODE_ENV === "development") return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    void navigator.serviceWorker
      .register(SERVICE_WORKER_URL, { scope: "/", updateViaCache: "none" })
      .catch(() => undefined);
  }, []);

  return null;
}
