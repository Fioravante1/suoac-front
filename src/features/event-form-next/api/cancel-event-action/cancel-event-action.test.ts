import { beforeEach, describe, expect, it, vi } from "vitest";

import { cancelEventAction } from "./cancel-event-action";

const httpClientMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/http-client", () => ({
  endpoints: { events: { cancel: (id: string) => `/events/${id}/cancel` } },
  httpClient: httpClientMock,
}));

describe("cancelEventAction", () => {
  beforeEach(() => {
    httpClientMock.mockReset();
  });

  it("cancela por PATCH, sem corpo", async () => {
    httpClientMock.mockResolvedValue({ id: "event-1", status: "CANCELLED" });

    const result = await cancelEventAction("event-1");

    expect(result).toEqual({ success: true, data: { id: "event-1", status: "CANCELLED" } });
    expect(httpClientMock).toHaveBeenCalledWith("/events/event-1/cancel", { method: "PATCH" });
  });

  it("recusa evento vazio sem chamar a API", async () => {
    expect(await cancelEventAction("")).toEqual({ success: false, error: "Evento inválido." });
    expect(httpClientMock).not.toHaveBeenCalled();
  });

  it("devolve a recusa 403 da API", async () => {
    httpClientMock.mockRejectedValue(Object.assign(new Error("Sem permissão."), { status: 403 }));

    expect(await cancelEventAction("event-1")).toEqual({ success: false, error: "Sem permissão.", status: 403 });
  });

  it("usa a mensagem própria quando a falha não traz texto", async () => {
    httpClientMock.mockRejectedValue("rede");

    expect(await cancelEventAction("event-1")).toEqual({
      success: false,
      error: "Não foi possível cancelar o evento.",
    });
  });
});
