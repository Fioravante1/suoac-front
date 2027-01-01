import { beforeEach, describe, expect, it, vi } from "vitest";

import { addEventDayAction } from "./add-event-day-action";

const httpClientMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/http-client", () => ({
  endpoints: { eventDays: { create: (eventId: string) => `/events/${eventId}/days` } },
  httpClient: httpClientMock,
}));

const day = { date: "2026-10-25", departureTime: "06:00", returnTime: "18:00" };

describe("addEventDayAction", () => {
  beforeEach(() => {
    httpClientMock.mockReset();
  });

  it("cria o dia por POST com data e horários", async () => {
    httpClientMock.mockResolvedValue({ id: "day-9", ...day });

    const result = await addEventDayAction("event-1", day);

    expect(result).toEqual({ success: true, data: { id: "day-9", ...day } });
    expect(httpClientMock).toHaveBeenCalledWith("/events/event-1/days", { method: "POST", body: day });
  });

  it("recusa evento vazio sem chamar a API", async () => {
    expect(await addEventDayAction("", day)).toEqual({ success: false, error: "Evento inválido." });
    expect(httpClientMock).not.toHaveBeenCalled();
  });

  it("devolve o 409 de data repetida com o status", async () => {
    httpClientMock.mockRejectedValue(Object.assign(new Error("Já existe um dia nesta data."), { status: 409 }));

    expect(await addEventDayAction("event-1", day)).toEqual({
      success: false,
      error: "Já existe um dia nesta data.",
      status: 409,
    });
  });

  it("usa a mensagem própria quando a falha não traz texto", async () => {
    httpClientMock.mockRejectedValue("rede");

    expect(await addEventDayAction("event-1", day)).toEqual({
      success: false,
      error: "Não foi possível acrescentar o dia.",
    });
  });

  it.each([undefined, { date: "2026-10-10", departureTime: "6h", returnTime: "18:00" }])(
    "recusa o corpo inválido sem chamar a API: %j",
    async (payload) => {
      httpClientMock.mockClear();

      expect(await addEventDayAction("event-1", payload as never)).toEqual({
        success: false,
        error: "Revise os campos destacados e tente novamente.",
      });
      expect(httpClientMock).not.toHaveBeenCalled();
    },
  );
});
