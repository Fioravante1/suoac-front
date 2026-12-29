import { beforeEach, describe, expect, it, vi } from "vitest";

import { HttpError } from "@/shared/api/http-client";

import { SEAT_TAKEN_CODE } from "../model";

import { movePassengerSeatAction } from "./move-passenger-seat-action";

const mocks = vi.hoisted(() => ({ httpClient: vi.fn() }));

vi.mock("@/shared/api/http-client", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  httpClient: mocks.httpClient,
}));

const input = { eventPassengerId: "ep-1", eventDayId: "day-1", busId: "bus-7", seatNumber: 19 };

describe("movePassengerSeatAction", () => {
  beforeEach(() => vi.clearAllMocks());

  it("envia o ônibus e a poltrona para o dia da inscrição", async () => {
    const data = { eventPassengerId: "ep-1", eventDayId: "day-1", busId: "bus-7", busNumber: 7, seatNumber: 19 };
    mocks.httpClient.mockResolvedValue(data);

    await expect(movePassengerSeatAction(input)).resolves.toEqual({ success: true, data });
    expect(mocks.httpClient).toHaveBeenCalledWith("/event-passengers/ep-1/days/day-1/seat", {
      method: "PATCH",
      body: { busId: "bus-7", seatNumber: 19 },
    });
  });

  it("devolve o código da recusa, para a tela reconhecer a poltrona ocupada", async () => {
    mocks.httpClient.mockRejectedValue(
      new HttpError(409, "Esta poltrona já está ocupada", { code: SEAT_TAKEN_CODE, field: "seatNumber" }),
    );

    await expect(movePassengerSeatAction(input)).resolves.toEqual({
      success: false,
      error: "Esta poltrona já está ocupada",
      code: SEAT_TAKEN_CODE,
    });
  });

  it("não expõe o erro interno numa falha de rede", async () => {
    mocks.httpClient.mockRejectedValue(new TypeError("fetch failed"));

    await expect(movePassengerSeatAction(input)).resolves.toEqual({
      success: false,
      error: "Não foi possível trocar a poltrona. Tente novamente.",
    });
  });

  it("não chama a API sem inscrição, dia ou ônibus", async () => {
    const result = await movePassengerSeatAction({ ...input, busId: "" });

    expect(result.success).toBe(false);
    expect(mocks.httpClient).not.toHaveBeenCalled();
  });
});
