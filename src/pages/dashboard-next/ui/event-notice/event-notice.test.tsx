import { render, screen } from "@testing-library/react";
import { Ban } from "lucide-react";
import { expect, it } from "vitest";

import { EventNotice } from "./event-notice";

it("mostra o título e a explicação", () => {
  render(<EventNotice icon={Ban} title="Evento cancelado" description="Nada a fazer." tone="critical" />);

  expect(screen.getByRole("region", { name: "Evento cancelado" })).toHaveTextContent("Nada a fazer.");
  expect(screen.getByRole("heading", { level: 2, name: "Evento cancelado" })).toBeInTheDocument();
});
