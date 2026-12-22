import { PasswordStrengthMeter } from "suoac-front";

export const Vazio = () => (
  <div style={{ width: 380 }}>
    <PasswordStrengthMeter value="" />
  </div>
);

export const Fraca = () => (
  <div style={{ width: 380 }}>
    <PasswordStrengthMeter value="assembleia" />
  </div>
);

export const QuaseLa = () => (
  <div style={{ width: 380 }}>
    <PasswordStrengthMeter value="Assembleia27" />
  </div>
);

export const Forte = () => (
  <div style={{ width: 380 }}>
    <PasswordStrengthMeter value="Assembleia#2027" />
  </div>
);

export const SoBarras = () => (
  <div style={{ width: 380 }}>
    <PasswordStrengthMeter value="Abc1" barsOnly />
  </div>
);
