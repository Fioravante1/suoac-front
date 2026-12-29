import { CalendarOff } from "lucide-react";

import { EventNotice } from "../event-notice";

/** A API não mostra à congregação evento de que ela não participa: sem o aviso, a página ficaria vazia. */
export function CongregationWithoutEvent() {
  return (
    <EventNotice
      icon={CalendarOff}
      title="Nenhum evento ativo"
      description="Quando o circuito abrir um evento com a sua congregação, ele aparece aqui."
      tone="neutral"
    />
  );
}
