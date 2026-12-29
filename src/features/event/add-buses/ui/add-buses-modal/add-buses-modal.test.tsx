import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ isCircuitUser: true }));

vi.mock("@/shared/auth", () => ({ useAuthPermissions: () => ({ isCircuitUser: mocks.isCircuitUser }) }));
vi.mock("../add-buses-dialog", () => ({
  AddBusesDialog: ({ initialDayId }: { initialDayId?: string }) => <div role="dialog">{initialDayId}</div>,
}));

import { AddBusesModal } from "./add-buses-modal";

describe("AddBusesModal", () => {
  beforeEach(() => {
    mocks.isCircuitUser = true;
  });

  it("abre com o dia recebido", () => {
    render(<AddBusesModal eventId="event-1" open onClose={vi.fn()} initialDayId="day-2" />);

    expect(screen.getByRole("dialog")).toHaveTextContent("day-2");
  });

  it("não monta nada fechado", () => {
    render(<AddBusesModal eventId="event-1" open={false} onClose={vi.fn()} />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("não abre para os papéis da congregação", () => {
    mocks.isCircuitUser = false;
    render(<AddBusesModal eventId="event-1" open onClose={vi.fn()} />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
