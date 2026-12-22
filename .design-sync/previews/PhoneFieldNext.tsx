import { PhoneFieldNext } from "suoac-front";

export const Padrao = () => (
  <div style={{ width: 380 }}>
    <PhoneFieldNext label="Celular (WhatsApp)" />
  </div>
);

export const Preenchido = () => (
  <div style={{ width: 380 }}>
    <PhoneFieldNext label="Celular (WhatsApp)" defaultValue="(19) 99876-5432" />
  </div>
);

export const ComErro = () => (
  <div style={{ width: 380 }}>
    <PhoneFieldNext label="Celular (WhatsApp)" defaultValue="(19) 9987" error="Informe o DDD e o número completo." />
  </div>
);

export const Desabilitado = () => (
  <div style={{ width: 380 }}>
    <PhoneFieldNext label="Celular (WhatsApp)" defaultValue="(19) 99876-5432" disabled />
  </div>
);
