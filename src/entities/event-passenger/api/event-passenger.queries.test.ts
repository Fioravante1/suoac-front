import { beforeEach, expect, it, vi } from "vitest";

const httpClientMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/http-client", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  httpClient: httpClientMock,
}));

import { fetchEventPassenger, fetchEventPassengers } from "./event-passenger.queries";

beforeEach(() => httpClientMock.mockResolvedValue({}));

it("busca a página pedida dos inscritos no evento", async () => {
  await fetchEventPassengers("event-1", 2);

  expect(httpClientMock).toHaveBeenCalledWith("/events/event-1/passengers?page=2&limit=10");
});

it("busca uma inscrição", async () => {
  await fetchEventPassenger("ep-1");

  expect(httpClientMock).toHaveBeenCalledWith("/event-passengers/ep-1");
});
