"use client";

import { type ReactNode, createContext, use } from "react";

/** Quantas camadas (modais) envolvem quem chama na árvore; 0 fora de todas. */
const LayerDepthContext = createContext(0);

export function useLayerDepth(): number {
  return use(LayerDepthContext);
}

/**
 * Marca o conteúdo de uma camada: tudo o que é renderizado dentro dela passa a ter um nível a mais.
 * É o que deixa um menu em portal saber que está dentro de um modal, sem importar o modal.
 */
export function LayerDepthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const depth = useLayerDepth();

  return <LayerDepthContext value={depth + 1}>{children}</LayerDepthContext>;
}
