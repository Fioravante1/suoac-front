import { expect, it } from "vitest";

import { formatDeadlineDate } from "./deadline-date";

it("escreve o dia de São Paulo, mesmo com o instante já no dia seguinte em UTC", () => {
  expect(formatDeadlineDate("2026-10-13T02:59:59.999Z")).toBe("Segunda, 12/10");
  expect(formatDeadlineDate("2026-10-11T02:59:59.999Z")).toBe("Sábado, 10/10");
});
