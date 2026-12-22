import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { Button, ModalNext, TextFieldNext } from "suoac-front";

export const Detalhes = () => {
  const [open, setOpen] = useState(true);

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Abrir detalhes
      </Button>
      <ModalNext
        open={open}
        onClose={() => setOpen(false)}
        title="Assembleia de Circuito 2027"
        subtitle="12 e 13 de abril · Salão de Assembleias de Campinas"
        icon={<CalendarDays size={20} strokeWidth={1.8} />}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Fechar
            </Button>
            <Button onClick={() => setOpen(false)}>Publicar evento</Button>
          </>
        }
      >
        <div style={{ display: "grid", gap: "var(--suoac-space-4)" }}>
          <p style={{ color: "var(--suoac-color-text-secondary)" }}>
            O evento ainda é um rascunho. Ao publicar, as congregações participantes recebem o aviso e as inscrições de
            passageiros são abertas.
          </p>
          <TextFieldNext label="Valor por passageiro" defaultValue="R$ 85,00" />
          <TextFieldNext label="Prazo de inscrição" defaultValue="28/03/2027" />
        </div>
      </ModalNext>
    </>
  );
};

export const SomenteTitulo = () => {
  const [open, setOpen] = useState(true);

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Abrir
      </Button>
      <ModalNext
        open={open}
        onClose={() => setOpen(false)}
        title="Cancelar inscrição?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Voltar
            </Button>
            <Button variant="destructive" onClick={() => setOpen(false)}>
              Cancelar inscrição
            </Button>
          </>
        }
      >
        <p style={{ color: "var(--suoac-color-text-secondary)" }}>
          Ana Souza perde a poltrona 14 do ônibus 2. Essa ação não pode ser desfeita.
        </p>
      </ModalNext>
    </>
  );
};
