import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ForgotPasswordStep } from "./forgot-password-step";

describe("ForgotPasswordStep", () => {
  it("mostra o e-mail da conta e a validade do link", () => {
    render(<ForgotPasswordStep email="marcos@gmail.com" serverError={null} />);

    expect(screen.getByText("marcos@gmail.com")).toBeInTheDocument();
    expect(screen.getByText(/vale por 1 hora e só pode ser usado uma vez/)).toBeInTheDocument();
    expect(screen.getByText(/continua conectado até criar a nova senha/)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("anuncia a falha do envio", () => {
    render(<ForgotPasswordStep email="marcos@gmail.com" serverError="Não foi possível enviar o link agora." />);

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível enviar o link agora.");
  });
});
