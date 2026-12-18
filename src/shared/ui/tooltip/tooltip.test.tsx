import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { createTokenResolver, extractBlock, extractDeclarationsOf, loadCss } from "@/shared/theme-testing";
import { Tooltip } from "./tooltip";

const globals = loadCss("app/globals.css");
const bubble = extractBlock(loadCss("src/shared/ui/tooltip/tooltip.module.css"), ".wrapper::after");

const lightDeclarations = extractDeclarationsOf(globals, ":root");
const valueInLight = createTokenResolver(lightDeclarations);
const valueInDark = createTokenResolver(extractDeclarationsOf(globals, 'html[data-theme="dark"]'), lightDeclarations);

const MINIMUM_TEXT_CONTRAST = 4.5;

function tokenOf(property: string): string {
  const declaration = bubble.match(new RegExp(`(?<![\\w-])${property}:\\s*var\\((--[\\w-]+)\\)`));

  if (!declaration) {
    throw new Error(`O balão não declara ${property} com um token`);
  }

  return declaration[1];
}

function relativeLuminance(hexColor: string): number {
  const channels = hexColor
    .replace("#", "")
    .match(/../g)
    ?.map((channel) => parseInt(channel, 16) / 255)
    .map((channel) => (channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));

  if (!channels || channels.length !== 3) {
    throw new Error(`Cor fora do formato #rrggbb: ${hexColor}`);
  }

  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(first: string, second: string): number {
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a);

  return (lighter + 0.05) / (darker + 0.05);
}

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
    const text = valueInTheme(tokenOf("color"));
    const background = valueInTheme(tokenOf("background"));

    expect(contrastRatio(text, background)).toBeGreaterThanOrEqual(MINIMUM_TEXT_CONTRAST);
  });
});
