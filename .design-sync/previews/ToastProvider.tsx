import { useEffect, useRef } from "react";
import { Button, useToast } from "suoac-front";

export const Variantes = () => {
  const toast = useToast();
  const shown = useRef(false);

  useEffect(() => {
    if (shown.current) return;
    shown.current = true;

    toast.success("Passageiro inscrito no evento.");
    toast.warning("O prazo de inscrição termina amanhã.");
    toast.error("Não foi possível salvar. Verifique sua conexão e tente novamente.", {
      action: { label: "Tentar novamente", onClick: () => {} },
    });
  }, [toast]);

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--suoac-space-3)" }}>
      <Button variant="secondary" size="small" onClick={() => toast.success("Pagamento registrado.")}>
        Sucesso
      </Button>
      <Button variant="secondary" size="small" onClick={() => toast.info("A lista de passageiros foi exportada.")}>
        Informação
      </Button>
      <Button variant="secondary" size="small" onClick={() => toast.warning("O ônibus 2 está com 3 poltronas livres.")}>
        Aviso
      </Button>
      <Button
        variant="secondary"
        size="small"
        onClick={() =>
          toast.error("Não foi possível carregar os eventos.", {
            action: { label: "Tentar novamente", onClick: () => {} },
          })
        }
      >
        Erro
      </Button>
    </div>
  );
};
