import { describe, expect, it } from "vitest";

import { DEFAULT_SEATS_PER_BUS } from "./event-form-options";

describe("DEFAULT_SEATS_PER_BUS", () => {
  it("é o padrão de 46 lugares do desenho", () => {
    expect(DEFAULT_SEATS_PER_BUS).toBe(46);
  });
});
