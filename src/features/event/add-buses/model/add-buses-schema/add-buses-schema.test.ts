import { describe, expect, it } from "vitest";

import { ADD_BUSES_ERRORS, BUS_LABEL_MAX_LENGTH, addBusesSchema, toAddBusesPayload } from "./add-buses-schema";

const values = { eventDayIds: ["day-1"], quantity: 1, label: "" };

describe("addBusesSchema", () => {
  it("aceita um dia, um ônibus e nenhuma identificação", () => {
    expect(addBusesSchema.safeParse(values).success).toBe(true);
  });

  it("exige ao menos um dia", () => {
    const result = addBusesSchema.safeParse({ ...values, eventDayIds: [] });

    expect(result.error?.issues[0]?.message).toBe(ADD_BUSES_ERRORS.DAY_REQUIRED);
  });

  it.each([0, 51, 1.5])("recusa a quantidade %s", (quantity) => {
    expect(addBusesSchema.safeParse({ ...values, quantity }).success).toBe(false);
  });

  it("conta o limite da identificação sem os espaços das pontas", () => {
    const label = "a".repeat(BUS_LABEL_MAX_LENGTH);

    expect(addBusesSchema.safeParse({ ...values, label: ` ${label} ` }).success).toBe(true);
    expect(addBusesSchema.safeParse({ ...values, label: `${label}a` }).success).toBe(false);
  });
});

describe("toAddBusesPayload", () => {
  it("envia a identificação aparada", () => {
    expect(toAddBusesPayload({ ...values, label: " ABC-1D23 " })).toEqual({
      eventDayIds: ["day-1"],
      quantity: 1,
      label: "ABC-1D23",
    });
  });

  it("deixa a identificação em branco fora do envio", () => {
    expect(toAddBusesPayload({ ...values, label: "  " })).toEqual({ eventDayIds: ["day-1"], quantity: 1 });
  });
});
