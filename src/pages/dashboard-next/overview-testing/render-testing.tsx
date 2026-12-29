import type { ReactElement, ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { vi } from "vitest";

import { createQueryClient } from "@/shared/api";

/** Renderiza com o cliente de consultas da aplicação, sem as novas tentativas automáticas. */
export function renderWithQuery(ui: ReactElement) {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { ...client.getDefaultOptions().queries, retry: false } });
  function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }

  return { client, ...render(ui, { wrapper }) };
}

/** Diz ao painel se a largura é a de desktop. Desfaça com `vi.unstubAllGlobals()`. */
export function mockPanelDesktop(matches: boolean): void {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
}
