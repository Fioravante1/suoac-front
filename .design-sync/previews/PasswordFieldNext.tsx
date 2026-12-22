import { Lock } from "lucide-react";
import { PasswordFieldNext } from "suoac-front";

export const Login = () => (
  <div style={{ width: 380 }}>
    <PasswordFieldNext
      label="Senha"
      autoComplete="current-password"
      placeholder="Sua senha"
      icon={<Lock size={18} strokeWidth={1.8} />}
      labelAction={
        <button
          type="button"
          style={{
            border: "none",
            background: "none",
            padding: 0,
            color: "var(--suoac-color-primary)",
            fontFamily: "inherit",
            fontSize: "var(--suoac-font-size-label)",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Esqueci a senha
        </button>
      }
    />
  </div>
);

export const Preenchida = () => (
  <div style={{ width: 380 }}>
    <PasswordFieldNext
      label="Nova senha"
      autoComplete="new-password"
      defaultValue="Assembleia#2027"
      icon={<Lock size={18} strokeWidth={1.8} />}
    />
  </div>
);

export const ComErro = () => (
  <div style={{ width: 380 }}>
    <PasswordFieldNext
      label="Senha atual"
      defaultValue="assembleia"
      icon={<Lock size={18} strokeWidth={1.8} />}
      error="Senha atual incorreta · 4 tentativas restantes"
    />
  </div>
);

export const ComAviso = () => (
  <div style={{ width: 380 }}>
    <PasswordFieldNext
      label="Nova senha"
      autoComplete="new-password"
      defaultValue="Assembleia#2027Assembleia#2027"
      icon={<Lock size={18} strokeWidth={1.8} />}
      notice="A senha colada foi cortada em 100 caracteres, o máximo aceito. Confira antes de salvar."
    />
  </div>
);

export const Desabilitado = () => (
  <div style={{ width: 380 }}>
    <PasswordFieldNext
      label="Senha"
      defaultValue="Assembleia#2027"
      icon={<Lock size={18} strokeWidth={1.8} />}
      disabled
    />
  </div>
);
