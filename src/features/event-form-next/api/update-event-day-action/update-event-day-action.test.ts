import { beforeEach, describe, expect, it, vi } from "vitest";

import { updateEventDayAction } from "./update-event-day-action";

const httpClientMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/http-client", () => ({
  endpoints: { eventDays: { update: (id: string) => `/event-days/${id}` } },
  httpClient: httpClientMock,
}));

describe("updateEventDayAction", () => {
  beforeEach(() => {
    httpClientMock.mockReset();
  });

  it("manda só os horários alterados", async () => {
    httpClientMock.mockResolvedValue({ id: "day-1" });

    const result = await updateEventDayAction("day-1", { departureTime: "06:30" });

    expect(result).toEqual({ success: true, data: { id: "day-1" } });
    expect(httpClientMock).toHaveBeenCalledWith("/event-days/day-1", {
      method: "PATCH",
      body: { departureTime: "06:30" },
    });
  });

  it("recusa dia vazio, horário inválido e alteração vazia sem chamar a API", async () => {
    expect(await updateEventDayAction("", { departureTime: "06:30" })).toEqual({
      success: false,
      error: "Dia inválido.",
    });
    expect(await updateEventDayAction("day-1", { returnTime: "6h" })).toEqual({
      success: false,
      error: "Informe um horário no formato HH:mm.",
    });
    expect(await updateEventDayAction("day-1", {})).toEqual({ success: false, error: "Nenhuma alteração detectada." });
    expect(httpClientMock).not.toHaveBeenCalled();
  });

  it("devolve a recusa da API", async () => {
    httpClientMock.mockRejectedValue(Object.assign(new Error("Dia cancelado."), { status: 422 }));

    expect(await updateEventDayAction("day-1", { returnTime: "19:00" })).toEqual({
      success: false,
      error: "Dia cancelado.",
      status: 422,
    });
  });

  it("usa a mensagem própria quando a falha não traz texto", async () => {
    httpClientMock.mockRejectedValue("rede");

    expect(await updateEventDayAction("day-1", { returnTime: "19:00" })).toEqual({
      success: false,
      error: "Não foi possível atualizar os horários.",
    });
  });
});
