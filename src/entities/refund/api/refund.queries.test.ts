import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchRefunds, fetchRefundsSummary } from "./refund.queries";

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }));

vi.mock("@/shared/api/http-client", () => ({
  endpoints: {
    refunds: {
      summary: (eventId: string) => `/events/${eventId}/refunds/summary`,
      list: (eventId: string) => `/events/${eventId}/refunds`,
    },
  },
  httpClient: mocks.httpClient,
}));

describe("refund.queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("busca o resumo de devoluções do evento", async () => {
    mocks.httpClient.mockResolvedValue({ totals: {}, congregations: [] });

    await fetchRefundsSummary("e1");

    expect(mocks.httpClient).toHaveBeenCalledWith("/events/e1/refunds/summary");
  });

  it("busca lançamentos de devolução filtrados por congregação", async () => {
    mocks.httpClient.mockResolvedValue([]);

    await fetchRefunds("e1", "g1");

    expect(mocks.httpClient).toHaveBeenCalledWith("/events/e1/refunds?congregationId=g1");
  });

  it("busca todos os lançamentos do evento quando congregationId não é informado", async () => {
    mocks.httpClient.mockResolvedValue([]);

    await fetchRefunds("e1");

    expect(mocks.httpClient).toHaveBeenCalledWith("/events/e1/refunds");
  });
});
