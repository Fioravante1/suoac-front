import { fireEvent, render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";

import { EVENT_DAY_STATUSES, EVENT_STATUSES, EVENT_TYPES, type EventType } from "@/entities/event";

import { buildEmptyDay, type EventFormAccess, type EventFormDayValues, type EventFormValues } from "../../model";

import { EventDaysField } from "./event-days-field";

const create: EventFormAccess = { mode: "create", isCoordinator: true };

interface HarnessProps {
  days: EventFormDayValues[];
  type?: EventType;
  access?: EventFormAccess;
  listError?: string;
  onAdd?: () => void;
  onRemove?: (index: number) => void;
  onCancelDay?: (index: number) => void;
}

function Harness({
  days,
  type = EVENT_TYPES.REGIONAL_CONVENTION,
  access = create,
  listError,
  onAdd = vi.fn(),
  onRemove = vi.fn(),
  onCancelDay = vi.fn(),
}: HarnessProps) {
  const { register, formState } = useForm<EventFormValues>({ defaultValues: { days } });

  return (
    <EventDaysField
      days={days}
      type={type}
      access={access}
      register={register}
      errors={formState.errors}
      listError={listError}
      onAdd={onAdd}
      onRemove={onRemove}
      onCancelDay={onCancelDay}
    />
  );
}

describe("EventDaysField", () => {
  it("mostra uma linha por dia, com a data, a saída e o retorno, e a contagem", () => {
    render(<Harness days={[buildEmptyDay({ date: "2026-10-23" }), buildEmptyDay({ date: "2026-10-24" })]} />);

    expect(screen.getByText("2 dias")).toBeInTheDocument();
    expect(screen.getByLabelText("Data do dia 1")).toHaveValue("2026-10-23");
    expect(screen.getByLabelText("Saída do dia 2")).toHaveValue("06:00");
    expect(screen.getByLabelText("Retorno do dia 2")).toHaveValue("18:00");
    expect(screen.getByText("Sex")).toBeInTheDocument();
  });

  it("acrescenta e remove dias ainda não salvos", () => {
    const onAdd = vi.fn();
    const onRemove = vi.fn();
    render(
      <Harness
        days={[buildEmptyDay({ date: "2026-10-23" }), buildEmptyDay({ date: "2026-10-24" })]}
        onAdd={onAdd}
        onRemove={onRemove}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Adicionar dia" }));
    fireEvent.click(screen.getByRole("button", { name: "Remover dia 2" }));

    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onRemove).toHaveBeenCalledWith(1);
  });

  it("não oferece remover o único dia", () => {
    render(<Harness days={[buildEmptyDay({ date: "2026-10-23" })]} />);

    expect(screen.queryByRole("button", { name: /Remover dia/ })).not.toBeInTheDocument();
  });

  it("trava a assembleia em um dia e explica", () => {
    render(<Harness type={EVENT_TYPES.ASSEMBLY} days={[buildEmptyDay({ date: "2026-10-23" })]} />);

    expect(screen.getByRole("button", { name: "Adicionar dia" })).toBeDisabled();
    expect(screen.getByText(/tem um único dia/)).toBeInTheDocument();
  });

  it("deixa a data do dia salvo só para leitura e libera os horários no rascunho", () => {
    render(
      <Harness
        access={{ mode: "edit", status: EVENT_STATUSES.DRAFT, isCoordinator: true }}
        days={[buildEmptyDay({ id: "day-1", date: "2026-10-23" }), buildEmptyDay({ id: "day-2", date: "2026-10-24" })]}
      />,
    );

    expect(screen.getByLabelText("Data do dia 1")).toBeDisabled();
    expect(screen.getByLabelText("Saída do dia 1")).toBeEnabled();
    expect(screen.getByRole("button", { name: "Remover dia 1" })).toBeInTheDocument();
  });

  it("em evento aberto troca o remover por cancelar dia, só para o Coordenador do arranjo de ônibus no circuito", () => {
    const onCancelDay = vi.fn();
    const days = [
      buildEmptyDay({ id: "day-1", date: "2026-10-23" }),
      buildEmptyDay({ id: "day-2", date: "2026-10-24" }),
    ];
    const { unmount } = render(
      <Harness
        access={{ mode: "edit", status: EVENT_STATUSES.OPEN, isCoordinator: true }}
        days={days}
        onCancelDay={onCancelDay}
      />,
    );

    expect(screen.queryByRole("button", { name: /Remover dia/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Cancelar dia" })[1]);
    expect(onCancelDay).toHaveBeenCalledWith(1);
    unmount();

    render(<Harness access={{ mode: "edit", status: EVENT_STATUSES.OPEN, isCoordinator: false }} days={days} />);

    expect(screen.queryByRole("button", { name: "Cancelar dia" })).not.toBeInTheDocument();
  });

  it("marca o dia cancelado e trava os campos dele", () => {
    render(
      <Harness
        access={{ mode: "edit", status: EVENT_STATUSES.OPEN, isCoordinator: true }}
        days={[
          buildEmptyDay({ id: "day-1", date: "2026-10-23", status: EVENT_DAY_STATUSES.CANCELLED }),
          buildEmptyDay({ id: "day-2", date: "2026-10-24" }),
        ]}
      />,
    );

    expect(screen.getByText("Cancelado")).toBeInTheDocument();
    expect(screen.getByText("1 dia")).toBeInTheDocument();
    expect(screen.getByLabelText("Saída do dia 1")).toBeDisabled();
  });

  it("mostra o erro da lista", () => {
    render(<Harness days={[buildEmptyDay({ date: "2026-10-23" })]} listError="Já existe um dia nesta data." />);

    expect(screen.getByRole("alert")).toHaveTextContent("Já existe um dia nesta data.");
  });
});
