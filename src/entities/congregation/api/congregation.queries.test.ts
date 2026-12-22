import { beforeEach, describe, expect, it, vi } from "vitest";

import { fetchAllCircuitCongregations } from "./congregation.queries";

const httpClientMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/http-client", () => ({
  endpoints: {
    congregations: {
      list: (circuitId: string) => `/circuits/${circuitId}/congregations`,
    },
  },
  httpClient: httpClientMock,
}));

function makeCongregation(id: string, name: string) {
  return {
    id,
    name,
    code: "10001",
    email: null,
    city: "Campinas",
    circuitId: "circuit-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("fetchAllCircuitCongregations", () => {
  beforeEach(() => {
    httpClientMock.mockReset();
  });

  it("faz uma única chamada quando todas cabem na primeira página", async () => {
    const firstPage = {
      data: [makeCongregation("c-1", "Central")],
      meta: { total: 1, page: 1, limit: 100, totalPages: 1 },
    };
    httpClientMock.mockResolvedValueOnce(firstPage);

    const result = await fetchAllCircuitCongregations("circuit-1");

    expect(httpClientMock).toHaveBeenCalledTimes(1);
    expect(httpClientMock).toHaveBeenCalledWith("/circuits/circuit-1/congregations?page=1&limit=100");
    expect(result).toEqual(firstPage);
  });

  it("busca a segunda página automaticamente quando o circuito tem mais de 100 congregações", async () => {
    httpClientMock
      .mockResolvedValueOnce({
        data: [makeCongregation("c-1", "Central")],
        meta: { total: 120, page: 1, limit: 100, totalPages: 2 },
      })
      .mockResolvedValueOnce({
        data: [makeCongregation("c-2", "Jardim Sul")],
        meta: { total: 120, page: 2, limit: 100, totalPages: 2 },
      });

    const result = await fetchAllCircuitCongregations("circuit-1");

    expect(httpClientMock).toHaveBeenCalledTimes(2);
    expect(httpClientMock).toHaveBeenNthCalledWith(1, "/circuits/circuit-1/congregations?page=1&limit=100");
    expect(httpClientMock).toHaveBeenNthCalledWith(2, "/circuits/circuit-1/congregations?page=2&limit=100");
    expect(result.data.map((item) => item.id)).toEqual(["c-1", "c-2"]);
    expect(result.meta).toEqual({ total: 120, page: 1, limit: 2, totalPages: 1 });
  });

  it("respeita o teto de 2 páginas (200 congregações) mesmo quando totalPages é maior", async () => {
    httpClientMock
      .mockResolvedValueOnce({
        data: [makeCongregation("c-1", "Central")],
        meta: { total: 250, page: 1, limit: 100, totalPages: 3 },
      })
      .mockResolvedValueOnce({
        data: [makeCongregation("c-2", "Jardim Sul")],
        meta: { total: 250, page: 2, limit: 100, totalPages: 3 },
      });

    const result = await fetchAllCircuitCongregations("circuit-1");

    expect(httpClientMock).toHaveBeenCalledTimes(2);
    expect(result.data.map((item) => item.id)).toEqual(["c-1", "c-2"]);
  });
});
