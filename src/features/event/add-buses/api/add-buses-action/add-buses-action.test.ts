import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  class HttpError extends Error {
    constructor(
      public readonly status: number,
      message: string,
    ) {
      super(message);
    }
  }

  return { httpClient: vi.fn(), HttpError };
});

vi.mock("@/shared/api/http-client", () => ({
  endpoints: { buses: { create: (eventId: string) => `/events/${eventId}/buses` } },
  httpClient: mocks.httpClient,
  HttpError: mocks.HttpError,
}));

import { ADD_BUSES_ERRORS } from "../../model";

import { addBusesAction } from "./add-buses-action";

const payload = { eventDayIds: ["day-1", "day-2"], quantity: 1, label: "ABC-1D23" };

describe("addBusesAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("envia o POST do contrato e devolve quantos ônibus foram criados", async () => {
    mocks.httpClient.mockResolvedValue([{ id: "bus-1" }, { id: "bus-2" }]);

    const result = await addBusesAction("event-1", payload);

    expect(mocks.httpClient).toHaveBeenCalledWith("/events/event-1/buses", { method: "POST", body: payload });
    expect(result).toEqual({ success: true, data: 2 });
  });

  it("repassa a recusa da API", async () => {
    mocks.httpClient.mockRejectedValue(new mocks.HttpError(409, "Não é possível cadastrar ônibus em um dia cancelado"));

    expect(await addBusesAction("event-1", payload)).toEqual({
      success: false,
      error: "Não é possível cadastrar ônibus em um dia cancelado",
    });
  });

  it.each([new mocks.HttpError(502, "Request failed with status 502"), new TypeError("fetch failed")])(
    "pede para conferir antes de repetir quando não dá para saber se gravou (%s)",
    async (error) => {
      mocks.httpClient.mockRejectedValue(error);

      expect(await addBusesAction("event-1", payload)).toEqual({
        success: false,
        error: ADD_BUSES_ERRORS.UNCONFIRMED,
      });
    },
  );

  it("recusa o evento vazio sem chamar a API", async () => {
    expect(await addBusesAction("", payload)).toEqual({ success: false, error: "Evento inválido." });
    expect(mocks.httpClient).not.toHaveBeenCalled();
  });

  it.each([undefined, { eventDayIds: [], quantity: 1 }, { eventDayIds: ["d1"], quantity: 51 }])(
    "recusa o corpo inválido sem chamar a API: %j",
    async (payload) => {
      mocks.httpClient.mockClear();

      expect(await addBusesAction("e1", payload as never)).toEqual({
        success: false,
        error: "Revise os campos destacados e tente novamente.",
      });
      expect(mocks.httpClient).not.toHaveBeenCalled();
    },
  );
});
