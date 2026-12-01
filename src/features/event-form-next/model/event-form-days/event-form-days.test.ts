import { describe, expect, it } from "vitest";

import { buildEmptyDay } from "../event-form-schema";

import { buildNextDay } from "./event-form-days";

describe("buildNextDay", () => {
  it("escolhe o dia seguinte à última data e repete os horários do último dia", () => {
    const next = buildNextDay([
      buildEmptyDay({ date: "2026-10-31", departureTime: "05:30", returnTime: "19:00" }),
      buildEmptyDay({ date: "2026-10-23", departureTime: "06:30", returnTime: "18:30" }),
    ]);

    expect(next).toMatchObject({ date: "2026-11-01", departureTime: "06:30", returnTime: "18:30", status: "ACTIVE" });
    expect(next.id).toBeUndefined();
  });

  it("vem sem data quando nenhum dia tem data", () => {
    expect(buildNextDay([buildEmptyDay()]).date).toBe("");
  });
});
