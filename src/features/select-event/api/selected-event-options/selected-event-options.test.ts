import { describe, expect, it, vi } from "vitest";

const fetchRead = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/api")>()),
  fetchRead: fetchRead,
}));

import { selectedEventOptions } from "./selected-event-options";

describe("selectedEventOptions", () => {
  it("guarda o evento selecionado sob as chaves de eventos do circuito", () => {
    expect(selectedEventOptions("circuit-1").queryKey).toEqual(["suoac", "events", "selected", "circuit-1"]);
  });

  it("lê o evento pela rota do front", async () => {
    fetchRead.mockResolvedValue(null);

    await selectedEventOptions("circuit-1").queryFn();

    expect(fetchRead).toHaveBeenCalledWith("/api/events/selected");
  });

  it("só consulta com um circuito", () => {
    expect(selectedEventOptions("").enabled).toBe(false);
    expect(selectedEventOptions("circuit-1").enabled).toBe(true);
  });

  it("não lança a falha para o error boundary, para não derrubar o layout", () => {
    expect(selectedEventOptions("circuit-1").throwOnError).toBe(false);
  });
});
