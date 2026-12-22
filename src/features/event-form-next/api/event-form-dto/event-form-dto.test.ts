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
  allCongregations: true,
  congregationIds: [],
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
      allCongregations: true,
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
    expect(dto).not.toHaveProperty("congregationIds");
  });

  it("manda congregationIds ordenados quando todas as congregações está desligado", () => {
    const dto = toCreateEventDto({
      ...values,
      allCongregations: false,
      congregationIds: ["c-2", "c-1", "c-2"],
    });

    expect(dto.allCongregations).toBe(false);
    expect(dto.congregationIds).toEqual(["c-1", "c-2"]);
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

  it("manda congregationIds só quando allCongregations é false e omite quando volta para true", () => {
    expect(toUpdateEventDto({ allCongregations: false, congregationIds: ["c-2", "c-1"] })).toEqual({
      allCongregations: false,
      congregationIds: ["c-1", "c-2"],
    });

    expect(toUpdateEventDto({ allCongregations: true, congregationIds: ["c-1"] })).toEqual({
      allCongregations: true,
    });

    expect(toUpdateEventDto({ congregationIds: ["c-2", "c-1"] })).toEqual({
      congregationIds: ["c-1", "c-2"],
    });
  });

  it("não manda nada quando nada mudou", () => {
    expect(toUpdateEventDto({})).toEqual({});
  });
});
