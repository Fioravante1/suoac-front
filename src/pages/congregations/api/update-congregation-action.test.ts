import { beforeEach, describe, expect, it, vi } from "vitest";

import { updateCongregationAction } from "./update-congregation-action";

const httpClientMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/http-client", () => ({
  endpoints: { congregations: { update: (id: string) => `/congregations/${id}` } },
  httpClient: httpClientMock,
}));

const dto = { code: "105478", name: "Taquaral", email: "taquaral@email.com", city: "Campinas" };

describe("updateCongregationAction", () => {
  beforeEach(() => {
    httpClientMock.mockReset();
  });

  it("envia o pedido à API", async () => {
    httpClientMock.mockResolvedValue({ id: "g1", ...dto });

    expect(await updateCongregationAction("id-1", dto)).toMatchObject({ success: true });
    expect(httpClientMock).toHaveBeenCalledWith("/congregations/id-1", {
      method: "PATCH",
      body: dto,
    });
  });

  it("repassa a recusa da API", async () => {
    httpClientMock.mockRejectedValue(new Error("Recusado pela API"));

    expect(await updateCongregationAction("id-1", dto)).toEqual({ success: false, error: "Recusado pela API" });
  });

  it("usa a mensagem própria quando a falha não traz texto", async () => {
    httpClientMock.mockRejectedValue("rede");

    expect(await updateCongregationAction("id-1", dto)).toEqual({
      success: false,
      error: "Erro ao atualizar congregação.",
    });
  });

  it.each([undefined, { ...dto, name: "" }, { ...dto, email: "taquaral" }])(
    "recusa o corpo inválido sem chamar a API: %j",
    async (payload) => {
      httpClientMock.mockClear();

      expect(await updateCongregationAction("id-1", payload as never)).toEqual({
        success: false,
        error: "Revise os campos destacados e tente novamente.",
      });
      expect(httpClientMock).not.toHaveBeenCalled();
    },
  );

  it("aceita a congregação sem e-mail, e não o envia", async () => {
    const withoutEmail = { code: dto.code, name: dto.name, city: dto.city };
    httpClientMock.mockResolvedValue({ id: "g1" });

    expect(await updateCongregationAction("id-1", withoutEmail)).toMatchObject({ success: true });
    expect(httpClientMock).toHaveBeenCalledWith("/congregations/id-1", { method: "PATCH", body: withoutEmail });
  });
});
