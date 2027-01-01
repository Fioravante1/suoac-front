import { beforeEach, describe, expect, it, vi } from "vitest";

import { deleteEventAction } from "./delete-event-action";

const httpClientMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/http-client", () => ({
  endpoints: { events: { delete: (id: string) => `/events/${id}` } },
  httpClient: httpClientMock,
}));

describe("deleteEventAction", () => {
  beforeEach(() => {
    httpClientMock.mockReset();
  });

  it("exclui o rascunho por DELETE", async () => {
    httpClientMock.mockResolvedValue(undefined);

    expect(await deleteEventAction("event-1")).toEqual({ success: true, data: undefined });
    expect(httpClientMock).toHaveBeenCalledWith("/events/event-1", { method: "DELETE" });
  });

  it("recusa evento vazio sem chamar a API", async () => {
    expect(await deleteEventAction("")).toEqual({ success: false, error: "Evento inválido." });
    expect(httpClientMock).not.toHaveBeenCalled();
  });

  it("devolve a recusa da API", async () => {
    httpClientMock.mockRejectedValue(Object.assign(new Error("Só rascunho."), { status: 422 }));

    expect(await deleteEventAction("event-1")).toEqual({ success: false, error: "Só rascunho.", status: 422 });
  });

  it("usa a mensagem própria quando a falha não traz texto", async () => {
    httpClientMock.mockRejectedValue("rede");

    expect(await deleteEventAction("event-1")).toEqual({ success: false, error: "Não foi possível excluir o evento." });
  });
});
