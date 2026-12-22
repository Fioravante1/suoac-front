import { Select } from "suoac-front";

export const ComPlaceholder = () => (
  <div style={{ width: 320 }}>
    <Select
      aria-label="Congregação"
      placeholder="Selecione a congregação"
      defaultValue=""
      options={[
        { value: "jardim-proenca", label: "Congregação Jardim Proença" },
        { value: "taquaral", label: "Congregação Taquaral" },
        { value: "barao-geraldo", label: "Congregação Barão Geraldo" },
      ]}
    />
  </div>
);
