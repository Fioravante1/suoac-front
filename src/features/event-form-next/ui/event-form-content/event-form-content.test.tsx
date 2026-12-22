import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { createQueryClient } from "@/shared/api";

import { EventFormContent } from "./event-form-content";

vi.mock("@/entities/congregation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/congregation")>()),
  congregationSelectOptions: (circuitId: string) => ({
    queryKey: ["suoac", "congregations", "select", circuitId],
    queryFn: () => Promise.resolve({ data: [], meta: { total: 0, page: 1, limit: 100, totalPages: 1 } }),
  }),
}));
vi.mock("@/entities/event-passenger", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/event-passenger")>()),
  financialSummaryOptions: (eventId: string) => ({
    queryKey: ["suoac", "financial-summary", "detail", eventId],
    queryFn: () => Promise.resolve({ congregations: [] }),
  }),
}));
vi.mock("@/shared/auth", () => ({
  redirectOnAuthError: () => false,
  useAuthPermissions: () => ({ userCircuitId: "circuit-1", isCircuitCoordinator: true }),
}));
vi.mock("@/shared/ui/toast", () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));

describe("EventFormContent", () => {
  it("devolve o foco ao gatilho informado quando o formulário fecha", async () => {
    const trigger = document.createElement("button");
    document.body.append(trigger);
    const client = createQueryClient();
    const view = render(
      <QueryClientProvider client={client}>
        <EventFormContent event={null} onClose={vi.fn()} onSaved={vi.fn()} returnFocusRef={{ current: trigger }} />
      </QueryClientProvider>,
    );

    expect(screen.getByRole("dialog", { name: "Novo evento" })).toHaveFocus();

    view.unmount();
    await Promise.resolve();

    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });
});
