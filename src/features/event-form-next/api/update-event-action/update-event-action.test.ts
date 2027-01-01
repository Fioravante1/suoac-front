import { beforeEach, describe, expect, it, vi } from "vitest";

import { updateEventAction } from "./update-event-action";

const httpClientMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/http-client", () => ({
  endpoints: { events: { update: (id: string) => `/events/${id}` } },
  httpClient: httpClientMock,
}));

describe("updateEventAction", () => {
  beforeEach(() => {
    httpClientMock.mockReset();
  });

  it("manda só os campos alterados em PATCH", async () => {
    httpClientMock.mockResolvedValue({ id: "event-1" });

    const result = await updateEventAction("event-1", { title: " Novo nome ", ticketPrice: "35" });

    expect(result).toEqual({ success: true, data: { id: "event-1" } });
    expect(httpClientMock).toHaveBeenCalledWith("/events/event-1", {
      method: "PATCH",
      body: { title: "Novo nome", ticketPrice: 35 },
    });
  });

  it("recusa evento vazio e alteração vazia sem chamar a API", async () => {
    expect(await updateEventAction("", { title: "A" })).toEqual({ success: false, error: "Evento inválido." });
    expect(await updateEventAction("event-1", {})).toEqual({ success: false, error: "Nenhuma alteração detectada." });
    expect(httpClientMock).not.toHaveBeenCalled();
  });

  it("devolve o status e o campo da recusa da API", async () => {
    httpClientMock.mockRejectedValue(Object.assign(new Error("Sem permissão."), { status: 403 }));

    expect(await updateEventAction("event-1", { title: "A" })).toEqual({
      success: false,
      error: "Sem permissão.",
      status: 403,
    });
  });

  it("usa a mensagem própria quando a falha não traz texto", async () => {
    httpClientMock.mockRejectedValue("rede");

    expect(await updateEventAction("event-1", { title: "Novo" })).toEqual({
      success: false,
      error: "Não foi possível atualizar o evento.",
    });
  });

  it.each([undefined, { title: 1 }, { ticketPrice: "dez" }, { registrationDeadline: "ontem" }])(
    "recusa o corpo inválido sem chamar a API: %j",
    async (payload) => {
      httpClientMock.mockClear();

      expect(await updateEventAction("event-1", payload as never)).toEqual({
        success: false,
        error: "Revise os campos destacados e tente novamente.",
      });
      expect(httpClientMock).not.toHaveBeenCalled();
    },
  );
});
