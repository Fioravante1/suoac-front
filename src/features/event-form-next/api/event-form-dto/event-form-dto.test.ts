import { describe, expect, it } from "vitest";

import { EVENT_TYPES } from "@/entities/event";

import { buildEmptyDay, type EventFormValues } from "../../model/event-form-schema";

import { toCreateEventDto, toUpdateEventDto } from "./event-form-dto";

const values: EventFormValues = {
  type: EVENT_TYPES.REGIONAL_CONVENTION,
  title: " Congresso 2026 ",
  venue: " Salão de Assembleias ",
  ticketPrice: "40,50",
  registrationDeadline: "2026-10-12",
  paymentDeadline: "2026-10-19",
  observations: "  ",
  days: [buildEmptyDay({ date: "2026-10-24" }), buildEmptyDay({ date: "2026-10-23", departureTime: "06:30" })],
};

describe("toCreateEventDto", () => {
  it("normaliza o texto, manda o local só como venue e ordena os dias por data", () => {
    expect(toCreateEventDto(values)).toEqual({
      title: "Congresso 2026",
      type: EVENT_TYPES.REGIONAL_CONVENTION,
      ticketPrice: 40.5,
      registrationDeadline: "2026-10-12",
      paymentDeadline: "2026-10-19",
      venue: "Salão de Assembleias",
      days: [
        { date: "2026-10-23", departureTime: "06:30", returnTime: "18:00" },
        { date: "2026-10-24", departureTime: "06:00", returnTime: "18:00" },
      ],
    });
  });

  it("inclui as observações quando preenchidas e nunca manda endereço, cidade ou UF", () => {
    const dto = toCreateEventDto({ ...values, observations: " Levar água " });

    expect(dto.observations).toBe("Levar água");
    expect(dto).not.toHaveProperty("address");
    expect(dto).not.toHaveProperty("city");
    expect(dto).not.toHaveProperty("state");
  });
});

describe("toUpdateEventDto", () => {
  it("converte só o que mudou", () => {
    expect(toUpdateEventDto({ title: " Novo ", ticketPrice: "35", observations: " " })).toEqual({
      title: "Novo",
      ticketPrice: 35,
      observations: "",
    });
  });

  it("não manda nada quando nada mudou", () => {
    expect(toUpdateEventDto({})).toEqual({});
  });
});
