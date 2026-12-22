import { CalendarDays, DollarSign } from "lucide-react";
import { Badge, InfoCard } from "suoac-front";

export const ResumoDePagamento = () => (
  <div style={{ width: 420 }}>
    <InfoCard
      items={[
        { label: "Total:", value: "R$ 85,00" },
        { label: "Pago:", value: "R$ 40,00" },
        { label: "Restante:", value: "R$ 45,00" },
      ]}
      footer={<Badge variant="attention">Parcial</Badge>}
    />
  </div>
);

export const Grade = () => (
  <div style={{ width: 520 }}>
    <InfoCard
      variant="grid"
      items={[
        { label: "Valor da passagem", value: "R$ 85,00", icon: <DollarSign size={20} aria-hidden="true" /> },
        { label: "Prazo de inscrição", value: "28/03/2027", icon: <CalendarDays size={20} aria-hidden="true" /> },
      ]}
    />
  </div>
);
