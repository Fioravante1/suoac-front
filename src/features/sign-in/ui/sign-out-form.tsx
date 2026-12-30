"use client";

import type { ReactNode } from "react";

import { signOut } from "../lib/sign-out";

type SignOutFormProps = Readonly<{
  className?: string;
  /** O botao de envio e, se houver, o aviso de saida: ambos leem o andamento por `useFormStatus`. */
  children: ReactNode;
}>;

/** Formulario que sai da conta. Componente de cliente porque a saida termina recarregando a pagina. */
export function SignOutForm({ className, children }: SignOutFormProps) {
  return (
    <form action={signOut} className={className}>
      {children}
    </form>
  );
}
