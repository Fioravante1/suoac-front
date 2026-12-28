import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { EVENT } from "../../overview-testing";

import { DeadlinesCard } from "./deadlines-card";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-10-07T15:00:00.000Z") });
});

afterEach(() => {
  vi.useRealTimers();
});

it("mostra cada marco com o dia e quanto falta", () => {
  render(<DeadlinesCard event={EVENT} />);

  const [registration, payment, boarding] = screen.getAllByRole("listitem");
  expect(registration).toHaveTextContent("12outInscrições encerramem 5 dias");
  expect(payment).toHaveTextContent("15outPagamentos atéem 8 dias");
  expect(boarding).toHaveTextContent("23outPrimeiro embarqueSexta, saída 06:00");
});
