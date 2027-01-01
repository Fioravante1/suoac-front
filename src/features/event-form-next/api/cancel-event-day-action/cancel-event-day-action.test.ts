import { beforeEach, describe, expect, it, vi } from "vitest";

import { cancelEventDayAction } from "./cancel-event-day-action";

const httpClientMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/http-client", () => ({
  endpoints: { eventDays: { cancel: (id: string) => `/event-days/${id}/cancel` } },
  httpClient: httpClientMock,
}));

describe("cancelEventDayAction", () => {
  beforeEach(() => {
    httpClientMock.mockReset();
  });

  it("cancela o dia por PATCH, sem corpo", async () => {
    httpClientMock.mockResolvedValue({ id: "day-1", status: "CANCELLED" });

    const result = await cancelEventDayAction("day-1");

    expect(result).toEqual({ success: true, data: { id: "day-1", status: "CANCELLED" } });
    expect(httpClientMock).toHaveBeenCalledWith("/event-days/day-1/cancel", { method: "PATCH" });
  });

  it("recusa dia vazio sem chamar a API", async () => {
    expect(await cancelEventDayAction("")).toEqual({ success: false, error: "Dia inválido." });
    expect(httpClientMock).not.toHaveBeenCalled();
  });

  it("devolve o 403 do assistente", async () => {
    httpClientMock.mockRejectedValue(Object.assign(new Error("Sem permissão."), { status: 403 }));

    expect(await cancelEventDayAction("day-1")).toEqual({ success: false, error: "Sem permissão.", status: 403 });
  });

  it("usa a mensagem própria quando a falha não traz texto", async () => {
    httpClientMock.mockRejectedValue("rede");

    expect(await cancelEventDayAction("day-1")).toEqual({ success: false, error: "Não foi possível cancelar o dia." });
  });
});
