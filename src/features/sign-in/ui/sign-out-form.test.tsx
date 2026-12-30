import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const signOut = vi.hoisted(() => vi.fn());

vi.mock("../lib/sign-out", () => ({ signOut }));

import { SignOutForm } from "./sign-out-form";

describe("SignOutForm", () => {
  it("sai da conta ao enviar", async () => {
    render(
      <SignOutForm className="saida">
        <button type="submit">Sair</button>
      </SignOutForm>,
    );

    const button = screen.getByRole("button", { name: "Sair" });
    expect(button.closest("form")).toHaveClass("saida");

    fireEvent.click(button);

    await waitFor(() => expect(signOut).toHaveBeenCalledOnce());
  });
});
