import { RefreshCw } from "lucide-react";
import { Button, ErrorState } from "suoac-front";

export const ErroDeCarregamento = () => (
  <ErrorState
    title="Não foi possível carregar os eventos"
    description="Verifique sua conexão e tente novamente."
    action={
      <Button>
        <RefreshCw size={18} aria-hidden="true" />
        Tentar novamente
      </Button>
    }
  />
);

export const ComAcaoSecundaria = () => (
  <ErrorState
    title="Não foi possível carregar o evento"
    description="Verifique sua conexão e tente novamente."
    action={<Button>Tentar de novo</Button>}
    secondaryAction={<Button variant="ghost">Voltar para eventos</Button>}
  />
);
