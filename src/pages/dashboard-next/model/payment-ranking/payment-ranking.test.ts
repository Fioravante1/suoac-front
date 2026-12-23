import { describe, expect, it } from "vitest";

import { buildCongregations } from "../../overview-testing";

import { getLowestPaidCongregations, getTopPaidCongregations, isPaymentOnTrack } from "./payment-ranking";

describe("getTopPaidCongregations", () => {
  it("corta no limite e numera a partir de 1, na ordem da API", () => {
    const top = getTopPaidCongregations(buildCongregations([100, 80, 45, null]), 2);

    expect(top.map(({ position, paidPercentage }) => [position, paidPercentage])).toEqual([
      [1, 100],
      [2, 80],
    ]);
  });
});

describe("getLowestPaidCongregations", () => {
  it("traz as menores primeiro, com a posição no circuito, e pula quem não tem percentual", () => {
    const lowest = getLowestPaidCongregations(buildCongregations([100, 80, 45, 0, null]), 3);

    expect(lowest.map(({ position, paidPercentage }) => [position, paidPercentage])).toEqual([
      [4, 0],
      [3, 45],
      [2, 80],
    ]);
  });

  it("no empate, mantém a ordem da API e não deixa de fora a primeira", () => {
    const lowest = getLowestPaidCongregations(buildCongregations([50, 0, 0, 0]), 2);

    expect(lowest.map(({ position }) => position)).toEqual([2, 3]);
  });

  it("fica vazio quando ninguém tem percentual", () => {
    expect(getLowestPaidCongregations(buildCongregations([null, null]), 5)).toEqual([]);
  });
});

it("considera em dia a partir de 75%", () => {
  expect(isPaymentOnTrack(74)).toBe(false);
  expect(isPaymentOnTrack(75)).toBe(true);
});
