import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ResetLinkSentStep } from "./reset-link-sent-step";

function renderStep(onResend = vi.fn().mockResolvedValue(true), serverError: string | null = null) {
  render(
    <ResetLinkSentStep email="marcos@gmail.com" isResending={false} serverError={serverError} onResend={onResend} />,
  );

  return onResend;
}

describe("ResetLinkSentStep", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("diz para onde o link foi e segura o reenvio por 60 segundos", () => {
    renderStep();

    expect(screen.getByText("marcos@gmail.com")).toBeInTheDocument();
    expect(screen.getByText("Reenviar em 1:00")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reenviar link" })).not.toBeInTheDocument();
  });

  it("conta os segundos até liberar o botão de reenviar", async () => {
    renderStep();

    await Array.from({ length: 60 }).reduce<Promise<void>>(async (previous) => {
      await previous;
      await act(async () => {
        vi.advanceTimersByTime(1000);
      });
    }, Promise.resolve());

    expect(screen.getByRole("button", { name: "Reenviar link" })).toBeEnabled();
  });

  it("recomeça a contagem depois de um reenvio que deu certo, e só então", async () => {
    const onResend = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    renderStep(onResend);
    await Array.from({ length: 60 }).reduce<Promise<void>>(async (previous) => {
      await previous;
      await act(async () => {
        vi.advanceTimersByTime(1000);
      });
    }, Promise.resolve());

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Reenviar link" })));
    expect(screen.getByRole("button", { name: "Reenviar link" })).toBeInTheDocument();

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Reenviar link" })));
    expect(screen.getByText("Reenviar em 1:00")).toBeInTheDocument();
    expect(onResend).toHaveBeenCalledTimes(2);
  });

  it("anuncia a falha do reenvio", () => {
    renderStep(undefined, "Muitas tentativas em pouco tempo.");

    expect(screen.getByRole("alert")).toHaveTextContent("Muitas tentativas em pouco tempo.");
  });
});
