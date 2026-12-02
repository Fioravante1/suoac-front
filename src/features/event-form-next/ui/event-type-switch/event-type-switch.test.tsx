import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EVENT_TYPES } from "@/entities/event";

import { EventTypeSwitch } from "./event-type-switch";

describe("EventTypeSwitch", () => {
  it("lista os três tipos com os nomes do desenho e marca o escolhido", () => {
    render(<EventTypeSwitch value={EVENT_TYPES.REGIONAL_CONVENTION} onChange={vi.fn()} />);

    expect(screen.getByRole("radiogroup", { name: "Tipo de evento" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Assembleia de circuito" })).toHaveAttribute("aria-checked", "false");
    expect(screen.getByRole("radio", { name: "Congresso regional" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Outro" })).toBeInTheDocument();
  });

  it("avisa o tipo escolhido", () => {
    const onChange = vi.fn();
    render(<EventTypeSwitch value={EVENT_TYPES.ASSEMBLY} onChange={onChange} />);

    fireEvent.click(screen.getByRole("radio", { name: "Outro" }));

    expect(onChange).toHaveBeenCalledWith(EVENT_TYPES.OTHER);
  });

  it("fica só para leitura na edição, explicando por quê", () => {
    render(<EventTypeSwitch value={EVENT_TYPES.ASSEMBLY} onChange={vi.fn()} disabled />);

    expect(screen.getByRole("radio", { name: "Outro" })).toBeDisabled();
    expect(screen.getByRole("radiogroup")).toHaveAccessibleDescription("O tipo não muda depois de salvo.");
  });

  it("mostra o erro do tipo", () => {
    render(<EventTypeSwitch value={EVENT_TYPES.ASSEMBLY} onChange={vi.fn()} error="Selecione o tipo de evento." />);

    expect(screen.getByRole("alert")).toHaveTextContent("Selecione o tipo de evento.");
  });

  it("tem uma só parada de Tab: a opção escolhida", () => {
    render(<EventTypeSwitch value={EVENT_TYPES.REGIONAL_CONVENTION} onChange={vi.fn()} />);

    expect(screen.getByRole("radio", { name: "Congresso regional" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("radio", { name: "Assembleia de circuito" })).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("radio", { name: "Outro" })).toHaveAttribute("tabindex", "-1");
  });

  it.each([
    ["ArrowRight", EVENT_TYPES.ASSEMBLY, EVENT_TYPES.REGIONAL_CONVENTION],
    ["ArrowDown", EVENT_TYPES.REGIONAL_CONVENTION, EVENT_TYPES.OTHER],
    ["ArrowLeft", EVENT_TYPES.REGIONAL_CONVENTION, EVENT_TYPES.ASSEMBLY],
    ["ArrowUp", EVENT_TYPES.OTHER, EVENT_TYPES.REGIONAL_CONVENTION],
    ["ArrowRight", EVENT_TYPES.OTHER, EVENT_TYPES.ASSEMBLY],
    ["ArrowLeft", EVENT_TYPES.ASSEMBLY, EVENT_TYPES.OTHER],
    ["Home", EVENT_TYPES.OTHER, EVENT_TYPES.ASSEMBLY],
    ["End", EVENT_TYPES.ASSEMBLY, EVENT_TYPES.OTHER],
  ])("a seta %s a partir de %s escolhe %s", (key, from, to) => {
    const onChange = vi.fn();
    render(<EventTypeSwitch value={from} onChange={onChange} />);

    fireEvent.keyDown(screen.getByRole("radio", { checked: true }), { key });

    expect(onChange).toHaveBeenCalledWith(to);
  });

  it("move o foco junto com a escolha", () => {
    render(<EventTypeSwitch value={EVENT_TYPES.ASSEMBLY} onChange={vi.fn()} />);

    fireEvent.keyDown(screen.getByRole("radio", { checked: true }), { key: "ArrowRight" });

    expect(screen.getByRole("radio", { name: "Congresso regional" })).toHaveFocus();
  });

  it("ignora as setas quando só para leitura e outras teclas", () => {
    const onChange = vi.fn();
    const { rerender } = render(<EventTypeSwitch value={EVENT_TYPES.ASSEMBLY} onChange={onChange} disabled />);

    fireEvent.keyDown(screen.getByRole("radiogroup"), { key: "ArrowRight" });
    rerender(<EventTypeSwitch value={EVENT_TYPES.ASSEMBLY} onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole("radio", { checked: true }), { key: "a" });

    expect(onChange).not.toHaveBeenCalled();
  });

  it("as setas passam por cima do tipo que descartaria dados, mas o clique ainda o escolhe", () => {
    const onChange = vi.fn();
    render(
      <EventTypeSwitch
        value={EVENT_TYPES.REGIONAL_CONVENTION}
        onChange={onChange}
        skippedByKeyboard={[EVENT_TYPES.ASSEMBLY]}
      />,
    );

    fireEvent.keyDown(screen.getByRole("radio", { checked: true }), { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith(EVENT_TYPES.OTHER);

    fireEvent.keyDown(screen.getByRole("radio", { checked: true }), { key: "Home" });
    expect(onChange).toHaveBeenLastCalledWith(EVENT_TYPES.REGIONAL_CONVENTION);

    fireEvent.click(screen.getByRole("radio", { name: "Assembleia de circuito" }));
    expect(onChange).toHaveBeenLastCalledWith(EVENT_TYPES.ASSEMBLY);
  });
});
