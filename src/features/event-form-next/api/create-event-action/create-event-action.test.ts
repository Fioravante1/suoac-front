import { beforeEach, describe, expect, it, vi } from "vitest";

import { buildCreateDefaultValues, buildEmptyDay, type EventFormValues } from "../../model/event-form-schema";

import { createEventAction } from "./create-event-action";

const httpClientMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/http-client", () => ({
  endpoints: { events: { create: (circuitId: string) => `/circuits/${circuitId}/events` } },
  httpClient: httpClientMock,
}));

const values: EventFormValues = {
  ...buildCreateDefaultValues(),
  title: "Assembleia de Circuito",
  venue: "Salão de Assembleias",
  ticketPrice: "40",
  registrationDeadline: "2026-10-12",
  paymentDeadline: "2026-10-19",
  days: [buildEmptyDay({ date: "2026-10-23" })],
};

describe("createEventAction", () => {
  beforeEach(() => {
    httpClientMock.mockReset();
  });

  it("cria o evento com os dias no corpo, sem endereço, cidade nem UF", async () => {
    httpClientMock.mockResolvedValue({ id: "event-1" });

    const result = await createEventAction("circuit-1", values);

    expect(result).toEqual({ success: true, data: { id: "event-1" } });
    expect(httpClientMock).toHaveBeenCalledWith("/circuits/circuit-1/events", {
      method: "POST",
      body: {
        title: "Assembleia de Circuito",
        type: "ASSEMBLY",
        ticketPrice: 40,
        registrationDeadline: "2026-10-12",
        paymentDeadline: "2026-10-19",
        venue: "Salão de Assembleias",
        allCongregations: true,
        days: [{ date: "2026-10-23", departureTime: "06:00", returnTime: "18:00" }],
      },
    });
  });

  it("manda allCongregations: false e congregationIds quando a escolha é parcial", async () => {
    httpClientMock.mockResolvedValue({ id: "event-1" });

    await createEventAction("circuit-1", {
      ...values,
      allCongregations: false,
      congregationIds: ["c-2", "c-1"],
    });

    expect(httpClientMock).toHaveBeenCalledWith("/circuits/circuit-1/events", {
      method: "POST",
      body: expect.objectContaining({
        allCongregations: false,
        congregationIds: ["c-1", "c-2"],
      }),
    });
  });

  it("não chama a API com valores inválidos", async () => {
    const result = await createEventAction("circuit-1", { ...values, title: "" });

    expect(result).toEqual({ success: false, error: "Revise os campos destacados e tente novamente." });
    expect(httpClientMock).not.toHaveBeenCalled();
  });

  it("não chama a API sem circuito", async () => {
    const result = await createEventAction("", values);

    expect(result).toEqual({ success: false, error: "Circuito inválido." });
    expect(httpClientMock).not.toHaveBeenCalled();
  });

  it("devolve a mensagem, o status e o campo da recusa da API", async () => {
    httpClientMock.mockRejectedValue(
      Object.assign(new Error("A assembleia tem um único dia."), { status: 422, body: { field: "days" } }),
    );

    expect(await createEventAction("circuit-1", values)).toEqual({
      success: false,
      error: "A assembleia tem um único dia.",
      status: 422,
      field: "days",
    });
  });

  it("usa a mensagem própria quando a falha não traz texto", async () => {
    httpClientMock.mockRejectedValue("rede");

    expect(await createEventAction("circuit-1", values)).toEqual({
      success: false,
      error: "Não foi possível criar o evento.",
    });
  });
});
