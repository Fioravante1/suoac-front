import { beforeEach, describe, expect, it, vi } from "vitest";

import { deleteCongregationAction } from "./delete-congregation-action";

const httpClientMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/http-client", () => ({
  endpoints: { congregations: { delete: (id: string) => `/congregations/${id}` } },
  httpClient: httpClientMock,
}));

const dto = { code: "105478", name: "Taquaral", email: "taquaral@email.com", city: "Campinas" };

describe("deleteCongregationAction", () => {
  beforeEach(() => {
    httpClientMock.mockReset();
  });

  it("envia o pedido à API", async () => {
    httpClientMock.mockResolvedValue({ id: "g1", ...dto });

    expect(await deleteCongregationAction("id-1")).toMatchObject({ success: true });
    expect(httpClientMock).toHaveBeenCalledWith("/congregations/id-1", {
      method: "DELETE",
    });
  });

  it("repassa a recusa da API", async () => {
    httpClientMock.mockRejectedValue(new Error("Recusado pela API"));

    expect(await deleteCongregationAction("id-1")).toEqual({ success: false, error: "Recusado pela API" });
  });

  it("usa a mensagem própria quando a falha não traz texto", async () => {
    httpClientMock.mockRejectedValue("rede");

    expect(await deleteCongregationAction("id-1")).toEqual({ success: false, error: "Erro ao excluir congregação." });
  });

  it("recusa o identificador vazio sem chamar a API", async () => {
    expect(await deleteCongregationAction("")).toEqual({ success: false, error: "Congregação inválida." });
    expect(httpClientMock).not.toHaveBeenCalled();
  });
});
