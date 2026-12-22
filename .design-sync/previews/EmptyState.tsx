import { Users } from "lucide-react";
import { Button, EmptyState } from "suoac-front";

export const SemInscricoes = () => (
  <EmptyState
    icon={<Users size={48} />}
    title="Nenhuma inscrição"
    description='Este evento ainda não tem passageiros inscritos. Clique em "Inscrever passageiro" para começar.'
    action={<Button>Inscrever passageiro</Button>}
  />
);
