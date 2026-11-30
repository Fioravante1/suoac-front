import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LayerDepthProvider, useLayerDepth } from "./layer-depth";

function Depth() {
  return <span data-testid="depth">{useLayerDepth()}</span>;
}

describe("useLayerDepth", () => {
  it("vale 0 fora de qualquer camada", () => {
    render(<Depth />);

    expect(screen.getByTestId("depth")).toHaveTextContent("0");
  });

  it("vale 1 dentro de uma camada", () => {
    render(
      <LayerDepthProvider>
        <Depth />
      </LayerDepthProvider>,
    );

    expect(screen.getByTestId("depth")).toHaveTextContent("1");
  });

  it("soma um a cada camada aninhada", () => {
    render(
      <LayerDepthProvider>
        <LayerDepthProvider>
          <LayerDepthProvider>
            <Depth />
          </LayerDepthProvider>
        </LayerDepthProvider>
      </LayerDepthProvider>,
    );

    expect(screen.getByTestId("depth")).toHaveTextContent("3");
  });
});
