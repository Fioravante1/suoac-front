import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  contrastRatio,
  createTokenResolver,
  declaredToken,
  extractBlock,
  extractDeclarationsOf,
  loadCss,
} from "@/shared/theme-testing";
import { Tooltip } from "./tooltip";

const globals = loadCss("app/globals.css");
const bubble = extractBlock(loadCss("src/shared/ui/tooltip/tooltip.module.css"), ".wrapper::after");

const lightDeclarations = extractDeclarationsOf(globals, ":root");
const valueInLight = createTokenResolver(lightDeclarations);
const valueInDark = createTokenResolver(extractDeclarationsOf(globals, 'html[data-theme="dark"]'), lightDeclarations);

const MINIMUM_TEXT_CONTRAST = 4.5;

describe("Tooltip", () => {
  it("renderiza children e aplica data-tooltip", () => {
    render(
      <Tooltip content="Mensagem de ajuda">
        <button type="button">Ação</button>
      </Tooltip>,
    );

    expect(screen.getByText("Ação")).toBeInTheDocument();
    expect(screen.getByText("Ação").parentElement).toHaveAttribute("data-tooltip", "Mensagem de ajuda");
  });

  it.each([
    ["claro", valueInLight],
    ["escuro", valueInDark],
  ])("mantém o texto do balão legível no tema %s", (_theme, valueInTheme) => {
    const text = valueInTheme(declaredToken(bubble, "color"));
    const background = valueInTheme(declaredToken(bubble, "background"));

    expect(contrastRatio(text, background)).toBeGreaterThanOrEqual(MINIMUM_TEXT_CONTRAST);
  });
});
