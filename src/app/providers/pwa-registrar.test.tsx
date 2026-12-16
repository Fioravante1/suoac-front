import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PwaRegistrar } from "./pwa-registrar";

const originalServiceWorkerDescriptor = Object.getOwnPropertyDescriptor(navigator, "serviceWorker");

function restoreServiceWorker(): void {
  if (originalServiceWorkerDescriptor) {
    Object.defineProperty(navigator, "serviceWorker", originalServiceWorkerDescriptor);
    return;
  }

  delete (navigator as unknown as Record<string, unknown>).serviceWorker;
}

describe("PwaRegistrar", () => {
  afterEach(() => {
    restoreServiceWorker();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("registra /sw.js fora de development quando serviceWorker está disponível", () => {
    vi.stubEnv("NODE_ENV", "production");
    const register = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: { register },
    });

    render(<PwaRegistrar />);

    expect(register).toHaveBeenCalledWith("/sw.js", { scope: "/", updateViaCache: "none" });
  });

  it("não registra o service worker em development", () => {
    vi.stubEnv("NODE_ENV", "development");
    const register = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: { register },
    });

    render(<PwaRegistrar />);

    expect(register).not.toHaveBeenCalled();
  });

  it("não falha quando o navegador não suporta serviceWorker", () => {
    vi.stubEnv("NODE_ENV", "production");
    delete (navigator as unknown as Record<string, unknown>).serviceWorker;

    expect(() => render(<PwaRegistrar />)).not.toThrow();
  });

  it("ignora falhas de registro sem lançar erro", () => {
    vi.stubEnv("NODE_ENV", "production");
    const register = vi.fn().mockRejectedValue(new Error("blocked"));
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: { register },
    });

    expect(() => render(<PwaRegistrar />)).not.toThrow();
    expect(register).toHaveBeenCalledTimes(1);
  });
});
