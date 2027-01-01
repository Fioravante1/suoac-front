import { beforeEach, describe, expect, it, vi } from "vitest";

import { removeEventDayAction } from "./remove-event-day-action";

const httpClientMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/http-client", () => ({
  endpoints: { eventDays: { delete: (id: string) => `/event-days/${id}` } },
  httpClient: httpClientMock,
}));

describe("removeEventDayAction", () => {
  beforeEach(() => {
    httpClientMock.mockReset();
  });

  it("remove o dia por DELETE", async () => {
    httpClientMock.mockResolvedValue(undefined);

    expect(await removeEventDayAction("day-1")).toEqual({ success: true, data: undefined });
    expect(httpClientMock).toHaveBeenCalledWith("/event-days/day-1", { method: "DELETE" });
  });

  it("recusa dia vazio sem chamar a API", async () => {
    expect(await removeEventDayAction("")).toEqual({ success: false, error: "Dia inválido." });
    expect(httpClientMock).not.toHaveBeenCalled();
  });

  it("devolve o 422 do último dia", async () => {
    httpClientMock.mockRejectedValue(Object.assign(new Error("O evento precisa de ao menos um dia."), { status: 422 }));

    expect(await removeEventDayAction("day-1")).toEqual({
      success: false,
      error: "O evento precisa de ao menos um dia.",
      status: 422,
    });
  });

  it("usa a mensagem própria quando a falha não traz texto", async () => {
    httpClientMock.mockRejectedValue("rede");

    expect(await removeEventDayAction("day-1")).toEqual({ success: false, error: "Não foi possível remover o dia." });
  });
});
