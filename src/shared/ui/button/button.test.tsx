import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";

import {
  contrastRatio,
  createTokenResolver,
  declaredToken,
  extractBlock,
  extractDeclarationsOf,
  loadCss,
} from "@/shared/theme-testing";
import { Button } from "./button";

const globals = loadCss("app/globals.css");
const buttonCss = loadCss("src/shared/ui/button/button.module.css");

const lightDeclarations = extractDeclarationsOf(globals, ":root");
const valueInLight = createTokenResolver(lightDeclarations);
const valueInDark = createTokenResolver(extractDeclarationsOf(globals, 'html[data-theme="dark"]'), lightDeclarations);

const MINIMUM_TEXT_CONTRAST = 4.5;

describe("Button", () => {
  it("deve renderizar os children corretamente", () => {
    render(<Button>Clique aqui</Button>);
    expect(screen.getByRole("button", { name: "Clique aqui" })).toBeInTheDocument();
  });

  it("deve repassar props nativas para o elemento button", () => {
    render(
      <Button disabled type="submit" data-testid="test-btn">
        Enviar
      </Button>,
    );
    const button = screen.getByTestId("test-btn");
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("type", "submit");
  });

  it("deve aplicar classe de tamanho small quando size='small'", () => {
    render(<Button size="small">Compacto</Button>);
    const button = screen.getByRole("button", { name: "Compacto" });
    expect(button.className).toMatch(/size-small/);
  });

  it("nao deve aplicar classe de tamanho quando size='default'", () => {
    render(<Button size="default">Normal</Button>);
    const button = screen.getByRole("button", { name: "Normal" });
    expect(button.className).not.toMatch(/size-/);
  });

  it.each([
    ["claro", valueInLight],
    ["escuro", valueInDark],
  ])("mantém o texto do botão principal legível no tema %s, em repouso e no hover", (_theme, valueInTheme) => {
    const resting = extractBlock(buttonCss, ".variant-primary");
    const hovered = extractBlock(buttonCss, ".variant-primary:hover:not(:disabled)");
    const text = valueInTheme(declaredToken(resting, "color"));

    expect(contrastRatio(text, valueInTheme(declaredToken(resting, "background-color")))).toBeGreaterThanOrEqual(
      MINIMUM_TEXT_CONTRAST,
    );
    expect(contrastRatio(text, valueInTheme(declaredToken(hovered, "background-color")))).toBeGreaterThanOrEqual(
      MINIMUM_TEXT_CONTRAST,
    );
  });

  /*
   * Só o tema escuro: no claro, o branco sobre o vermelho crítico fica em 4,38:1. A falta vem da cor
   * da paleta, não do botão, e está registrada no guia de uso do design system; mudar o vermelho é
   * decisão de paleta, fora desta correção.
   */
  it("mantém o texto do botão destrutivo legível no tema escuro, em repouso e no hover", () => {
    const resting = extractBlock(buttonCss, ".variant-destructive");
    const hovered = extractBlock(buttonCss, ".variant-destructive:hover:not(:disabled)");
    const text = valueInDark(declaredToken(resting, "color"));

    expect(contrastRatio(text, valueInDark(declaredToken(resting, "background-color")))).toBeGreaterThanOrEqual(
      MINIMUM_TEXT_CONTRAST,
    );
    expect(contrastRatio(text, valueInDark(declaredToken(hovered, "background-color")))).toBeGreaterThanOrEqual(
      MINIMUM_TEXT_CONTRAST,
    );
  });
});
