import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useEventFormActions } from "../../model";

import { EventFormHost } from "./event-form-host";

const mocks = vi.hoisted(() => ({
  selection: { event: null as null | { id: string; title: string }, selectEvent: vi.fn() },
  error: vi.fn(),
  redirect: vi.fn(),
  modalProps: null as null | Record<string, unknown>,
}));

vi.mock("@/features/select-event", () => ({ useSelectedEvent: () => mocks.selection }));
vi.mock("@/shared/auth", () => ({ redirectOnAuthError: mocks.redirect }));
vi.mock("@/shared/ui/toast", () => ({ useToast: () => ({ error: mocks.error, success: vi.fn() }) }));
vi.mock("@/features/event-form-next", () => ({
  EventFormModal: (props: { open: boolean; event: { title: string } | null; onSaved: (e: { id: string }) => void }) => {
    mocks.modalProps = props;

    return props.open ? <div role="dialog">{props.event ? `Editar ${props.event.title}` : "Criar"}</div> : null;
  },
}));

const focusRef = { current: null as HTMLElement | null };

function Buttons() {
  const actions = useEventFormActions();

  return (
    <>
      <button onClick={() => actions.openCreate()}>criar</button>
      <button onClick={() => actions.openEdit()}>editar</button>
      <button onClick={() => actions.openCreate(focusRef)}>criar com foco</button>
    </>
  );
}

describe("EventFormHost", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.selection.event = { id: "event-1", title: "Congresso 2026" };
    mocks.selection.selectEvent.mockResolvedValue({ success: true, data: {} });
  });

  it("começa fechado", () => {
    render(
      <EventFormHost>
        <Buttons />
      </EventFormHost>,
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("abre o formulário em branco para criar", () => {
    render(
      <EventFormHost>
        <Buttons />
      </EventFormHost>,
    );

    fireEvent.click(screen.getByRole("button", { name: "criar" }));

    expect(screen.getByRole("dialog")).toHaveTextContent("Criar");
  });

  it("abre o formulário com o evento selecionado para editar", () => {
    render(
      <EventFormHost>
        <Buttons />
      </EventFormHost>,
    );

    fireEvent.click(screen.getByRole("button", { name: "editar" }));

    expect(screen.getByRole("dialog")).toHaveTextContent("Editar Congresso 2026");
  });

  it("ignora a edição sem evento selecionado e não deixa o formulário armado para quando houver um", () => {
    mocks.selection.event = null;
    const { rerender } = render(
      <EventFormHost>
        <Buttons />
      </EventFormHost>,
    );

    fireEvent.click(screen.getByRole("button", { name: "editar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    mocks.selection.event = { id: "event-1", title: "Congresso 2026" };
    rerender(
      <EventFormHost>
        <Buttons />
      </EventFormHost>,
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("repassa ao formulário o gatilho para onde o foco volta", () => {
    render(
      <EventFormHost>
        <Buttons />
      </EventFormHost>,
    );

    fireEvent.click(screen.getByRole("button", { name: "criar com foco" }));

    expect((mocks.modalProps as unknown as { returnFocusRef: unknown }).returnFocusRef).toBe(focusRef);
  });

  it("seleciona o evento criado no shell e avisa se a troca falhar", async () => {
    mocks.selection.selectEvent.mockResolvedValue({ success: false, error: "Não foi possível trocar o evento." });
    render(
      <EventFormHost>
        <Buttons />
      </EventFormHost>,
    );
    fireEvent.click(screen.getByRole("button", { name: "criar" }));

    (mocks.modalProps as unknown as { onSaved: (event: { id: string }) => void }).onSaved({ id: "event-2" });

    expect(mocks.selection.selectEvent).toHaveBeenCalledWith("event-2");
    await vi.waitFor(() => expect(mocks.error).toHaveBeenCalledWith("Não foi possível trocar o evento."));
  });

  it("com a sessão expirada ao selecionar o evento criado, leva ao login em vez de avisar", async () => {
    const failure = { success: false, error: "Sessão expirada. Faça login novamente." };
    mocks.selection.selectEvent.mockResolvedValue(failure);
    mocks.redirect.mockReturnValueOnce(true);
    render(
      <EventFormHost>
        <Buttons />
      </EventFormHost>,
    );

    (mocks.modalProps as unknown as { onSaved: (event: { id: string }) => void }).onSaved({ id: "event-2" });

    await vi.waitFor(() => expect(mocks.redirect).toHaveBeenCalledExactlyOnceWith(failure));
    expect(mocks.error).not.toHaveBeenCalled();
  });

  it("não troca a seleção quando o evento salvo já é o selecionado", () => {
    render(
      <EventFormHost>
        <Buttons />
      </EventFormHost>,
    );

    (mocks.modalProps as unknown as { onSaved: (event: { id: string }) => void }).onSaved({ id: "event-1" });

    expect(mocks.selection.selectEvent).not.toHaveBeenCalled();
  });
});
