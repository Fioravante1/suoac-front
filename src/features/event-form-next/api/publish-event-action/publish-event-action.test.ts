import { beforeEach, describe, expect, it, vi } from "vitest";

import { publishEventAction } from "./publish-event-action";

const httpClientMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/http-client", () => ({
  endpoints: { events: { updateStatus: (id: string) => `/events/${id}/status` } },
  httpClient: httpClientMock,
}));

describe("publishEventAction", () => {
  beforeEach(() => {
    httpClientMock.mockReset();
  });

  it("troca o status do rascunho para OPEN", async () => {
    httpClientMock.mockResolvedValue({ id: "event-1", status: "OPEN" });

    const result = await publishEventAction("event-1");

    expect(result).toEqual({ success: true, data: { id: "event-1", status: "OPEN" } });
    expect(httpClientMock).toHaveBeenCalledWith("/events/event-1/status", {
      method: "PATCH",
      body: { status: "OPEN" },
    });
  });

  it("recusa evento vazio sem chamar a API", async () => {
    expect(await publishEventAction("")).toEqual({ success: false, error: "Evento inválido." });
    expect(httpClientMock).not.toHaveBeenCalled();
  });

  it("devolve a recusa da API com o status", async () => {
    httpClientMock.mockRejectedValue(Object.assign(new Error("Pelo menos um dia ativo."), { status: 422 }));

    expect(await publishEventAction("event-1")).toEqual({
      success: false,
      error: "Pelo menos um dia ativo.",
      status: 422,
    });
  });

  it("usa a mensagem própria quando a falha não traz texto", async () => {
    httpClientMock.mockRejectedValue("rede");

    expect(await publishEventAction("event-1")).toEqual({
      success: false,
      error: "Não foi possível abrir as inscrições.",
    });
  });
});
