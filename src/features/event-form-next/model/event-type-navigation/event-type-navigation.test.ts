import { describe, expect, it } from "vitest";

import { EVENT_TYPES, EVENT_TYPE_VALUES } from "@/entities/event";

import { isTypeNavigationKey, resolveTypeNavigation } from "./event-type-navigation";

const { ASSEMBLY, REGIONAL_CONVENTION, OTHER } = EVENT_TYPES;

describe("resolveTypeNavigation", () => {
  it.each([
    ["ArrowRight", ASSEMBLY, REGIONAL_CONVENTION],
    ["ArrowDown", REGIONAL_CONVENTION, OTHER],
    ["ArrowRight", OTHER, ASSEMBLY],
    ["ArrowLeft", ASSEMBLY, OTHER],
    ["ArrowUp", OTHER, REGIONAL_CONVENTION],
    ["Home", OTHER, ASSEMBLY],
    ["End", ASSEMBLY, OTHER],
  ])("%s a partir de %s leva a %s", (key, current, expected) => {
    expect(resolveTypeNavigation(EVENT_TYPE_VALUES, current, key)).toBe(expected);
  });

  it("pula a opção que descartaria dados e segue para a seguinte, dando a volta", () => {
    expect(resolveTypeNavigation(EVENT_TYPE_VALUES, REGIONAL_CONVENTION, "ArrowLeft", [ASSEMBLY])).toBe(OTHER);
    expect(resolveTypeNavigation(EVENT_TYPE_VALUES, OTHER, "ArrowRight", [ASSEMBLY])).toBe(REGIONAL_CONVENTION);
    expect(resolveTypeNavigation(EVENT_TYPE_VALUES, OTHER, "Home", [ASSEMBLY])).toBe(REGIONAL_CONVENTION);
  });

  it("devolve null sem para onde ir ou com tecla que não é de navegação", () => {
    expect(resolveTypeNavigation(EVENT_TYPE_VALUES, OTHER, "ArrowRight", [ASSEMBLY, REGIONAL_CONVENTION])).toBeNull();
    expect(resolveTypeNavigation(EVENT_TYPE_VALUES, OTHER, "a")).toBeNull();
  });
});

describe("isTypeNavigationKey", () => {
  it("reconhece as setas, Home e End", () => {
    expect(["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown", "Home", "End"].every(isTypeNavigationKey)).toBe(true);
    expect(isTypeNavigationKey("Enter")).toBe(false);
  });
});
