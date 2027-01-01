import { beforeEach, expect, it, vi } from "vitest";

import { eventDetailOptions } from "./event-detail-options";
import { eventHandler } from "./event-detail-query";

const EVENT_ID = "3f6f1a52-7c1e-4b1c-9d55-0a4a6c1f2b10";
const mocks = vi.hoisted(() => ({ httpClient: vi.fn(), getSession: vi.fn() }));

vi.mock("@/shared/api/http-client", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  httpClient: mocks.httpClient,
}));
vi.mock("@/shared/auth/session", () => ({ getSession: mocks.getSession }));

beforeEach(() => {
  mocks.getSession.mockResolvedValue({ id: "user-1" });
  mocks.httpClient.mockResolvedValue({ id: EVENT_ID });
});

it("a rota entrega o evento pedido no caminho", async () => {
  const response = await eventHandler(new Request(`http://localhost/api/events/${EVENT_ID}`), {
    params: Promise.resolve({ eventId: EVENT_ID }),
  });

  expect(await response.json()).toEqual({ id: EVENT_ID });
  expect(mocks.httpClient).toHaveBeenCalledWith(`/events/${EVENT_ID}`);
});

it("não consulta sem evento", () => {
  expect(eventDetailOptions("").enabled).toBe(false);
  expect(eventDetailOptions(EVENT_ID).enabled).toBe(true);
});
