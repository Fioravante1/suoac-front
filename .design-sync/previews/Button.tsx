import { Download, Pencil, Plus, Trash2 } from "lucide-react";
import { Button, Spinner } from "suoac-front";

export const Variantes = () => (
  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--suoac-space-3)" }}>
    <Button variant="primary">Publicar evento</Button>
    <Button variant="secondary">Salvar rascunho</Button>
    <Button variant="ghost">Cancelar</Button>
    <Button variant="destructive">Excluir evento</Button>
  </div>
);

export const ComIcone = () => (
  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--suoac-space-3)" }}>
    <Button>
      <Plus size={18} strokeWidth={2} aria-hidden />
      Novo passageiro
    </Button>
    <Button variant="secondary">
      <Download size={18} strokeWidth={1.8} aria-hidden />
      Exportar lista
    </Button>
    <Button variant="destructive">
      <Trash2 size={18} strokeWidth={1.8} aria-hidden />
      Remover
    </Button>
  </div>
);

export const Pequeno = () => (
  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--suoac-space-3)" }}>
    <Button size="small">Confirmar</Button>
    <Button size="small" variant="secondary">
      <Pencil size={16} strokeWidth={1.8} aria-hidden />
      Editar
    </Button>
    <Button size="small" variant="ghost">
      Ver detalhes
    </Button>
  </div>
);

export const Estados = () => (
  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--suoac-space-3)" }}>
    <Button disabled>Publicar evento</Button>
    <Button disabled aria-busy="true">
      <Spinner size="small" />
      Salvando…
    </Button>
  </div>
);

export const LarguraTotal = () => (
  <div style={{ width: 360 }}>
    <Button fullWidth>Entrar</Button>
  </div>
);
