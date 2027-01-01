import { beforeEach, describe, expect, it, vi } from "vitest";

import { createCongregationAction } from "./create-congregation-action";

const httpClientMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/http-client", () => ({
  endpoints: { congregations: { create: (id: string) => `/circuits/${id}` } },
  httpClient: httpClientMock,
}));

const dto = { code: "105478", name: "Taquaral", email: "taquaral@email.com", city: "Campinas" };

describe("createCongregationAction", () => {
  beforeEach(() => {
    httpClientMock.mockReset();
  });

  it("envia o pedido à API", async () => {
    httpClientMock.mockResolvedValue({ id: "g1", ...dto });

    expect(await createCongregationAction("id-1", dto)).toMatchObject({ success: true });
    expect(httpClientMock).toHaveBeenCalledWith("/circuits/id-1", {
      method: "POST",
      body: dto,
    });
  });

  it("repassa a recusa da API", async () => {
    httpClientMock.mockRejectedValue(new Error("Recusado pela API"));

    expect(await createCongregationAction("id-1", dto)).toEqual({ success: false, error: "Recusado pela API" });
  });

  it("usa a mensagem própria quando a falha não traz texto", async () => {
    httpClientMock.mockRejectedValue("rede");

    expect(await createCongregationAction("id-1", dto)).toEqual({
      success: false,
      error: "Erro ao criar congregação.",
    });
  });

  it.each([undefined, { ...dto, name: "" }, { ...dto, email: "taquaral" }])(
    "recusa o corpo inválido sem chamar a API: %j",
    async (payload) => {
      httpClientMock.mockClear();

      expect(await createCongregationAction("id-1", payload as never)).toEqual({
        success: false,
        error: "Revise os campos destacados e tente novamente.",
      });
      expect(httpClientMock).not.toHaveBeenCalled();
    },
  );
});
