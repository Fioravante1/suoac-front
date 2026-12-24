import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { OverviewCard } from "./overview-card";

it("é uma região com o nome do título, que pode receber o foco", () => {
  render(
    <OverviewCard title="Pagamentos" aside={<span>3</span>}>
      <p>Conteúdo</p>
    </OverviewCard>,
  );
  const region = screen.getByRole("region", { name: "Pagamentos" });

  region.focus();

  expect(region).toHaveFocus();
  expect(region).toHaveTextContent("Pagamentos3Conteúdo");
});
