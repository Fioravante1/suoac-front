import { describe, expect, it } from "vitest";

import { describeEnrollingCongregations } from "./empty-state-copy";

describe("describeEnrollingCongregations", () => {
  it("fica sem numero enquanto a contagem nao chegou", () => {
    expect(describeEnrollingCongregations(undefined)).toBe("");
  });

  it("omite o numero quando ha uma congregacao", () => {
    expect(describeEnrollingCongregations(1)).toBe(" da congregação");
  });

  it("diz o numero quando ha varias congregacoes", () => {
    expect(describeEnrollingCongregations(12)).toBe(" das 12 congregações");
  });
});
