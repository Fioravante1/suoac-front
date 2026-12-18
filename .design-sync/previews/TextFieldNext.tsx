import { Check, Mail, MapPin, Route, Search } from "lucide-react";
import { TextFieldNext } from "suoac-front";

export const Padrao = () => (
  <div style={{ display: "grid", gap: "var(--suoac-space-5)", width: 380 }}>
    <TextFieldNext label="Nome completo" placeholder="Seu nome" autoComplete="name" />
    <TextFieldNext label="Nome do evento" defaultValue="Assembleia de Circuito 2027" />
  </div>
);

export const ComIcone = () => (
  <div style={{ display: "grid", gap: "var(--suoac-space-5)", width: 380 }}>
    <TextFieldNext
      label="E-mail"
      type="email"
      placeholder="seu@email.com"
      icon={<Mail size={18} strokeWidth={1.8} />}
    />
    <TextFieldNext label="Circuito" placeholder="Ex.: SP-17" icon={<Route size={18} strokeWidth={1.8} />} />
    <TextFieldNext
      label="Buscar congregação"
      placeholder="Nome ou cidade"
      icon={<Search size={18} strokeWidth={1.8} />}
    />
  </div>
);

export const ErroDeValidacao = () => (
  <div style={{ display: "grid", gap: "var(--suoac-space-5)", width: 380 }}>
    <TextFieldNext
      label="E-mail"
      type="email"
      defaultValue="maria@exemplo"
      icon={<Mail size={18} strokeWidth={1.8} />}
      error="Informe um e-mail válido, como nome@exemplo.com"
    />
    <TextFieldNext label="Cidade" icon={<MapPin size={18} strokeWidth={1.8} />} error="Informe a cidade" />
  </div>
);

export const CampoTravadoComDica = () => (
  <div style={{ width: 380 }}>
    <TextFieldNext
      label="Valor por passageiro"
      defaultValue="R$ 85,00"
      disabled
      hint="Não dá mais para alterar com o evento neste status."
    />
  </div>
);

export const ConfirmacaoComVeredito = () => (
  <div style={{ display: "grid", gap: "var(--suoac-space-5)", width: 380 }}>
    <TextFieldNext
      label="Confirme a senha"
      type="password"
      defaultValue="Assembleia#2027"
      status="valid"
      labelAction={
        <span
          role="status"
          aria-live="polite"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 5,
            fontSize: "var(--suoac-font-size-caption)",
            fontWeight: "var(--suoac-font-weight-medium)",
            color: "var(--suoac-color-success)",
          }}
        >
          <Check size={13} strokeWidth={3} aria-hidden />
          As senhas coincidem
        </span>
      }
    />
    <TextFieldNext
      label="Confirme a senha"
      type="password"
      defaultValue="Assembleia#20"
      status="invalid"
      labelAction={
        <span
          role="status"
          aria-live="polite"
          style={{
            fontSize: "var(--suoac-font-size-caption)",
            fontWeight: "var(--suoac-font-weight-medium)",
            color: "var(--suoac-color-critical)",
          }}
        >
          As senhas não coincidem
        </span>
      }
    />
  </div>
);

export const Desabilitado = () => (
  <div style={{ width: 380 }}>
    <TextFieldNext label="E-mail" type="email" value="coordenador@suoac.app" readOnly disabled />
  </div>
);
