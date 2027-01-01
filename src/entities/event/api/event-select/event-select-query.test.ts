import { expect, it, vi } from "vitest";

const httpClientMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/http-client", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  httpClient: httpClientMock,
}));

import { fetchSelectableEvents } from "./event-select-query";

it("busca a primeira página dos eventos do circuito, com limite alto", async () => {
  await fetchSelectableEvents("circuit-1");

  expect(httpClientMock).toHaveBeenCalledWith("/circuits/circuit-1/events?page=1&limit=100");
});
