import { useState } from "react";

import type { BusPassenger } from "@/entities/bus";

import type { SeatPlace, SeatSwap } from "./seat-swap";

/** No celular a planta e a lista dividem a tela em abas; nas outras larguras aparecem juntas. */
export const BOARDING_TABS = { PLAN: "plan", PASSENGERS: "passengers" } as const;

export type BoardingTab = (typeof BOARDING_TABS)[keyof typeof BOARDING_TABS];

interface BoardingState {
  busId: string;
  /** Pela inscrição, e não pela poltrona: a escolha acompanha a pessoa quando ela muda de lugar. */
  selectedId: string | null;
  tab: BoardingTab;
  swap: SeatSwap | null;
}

export interface StartSwapInput {
  passenger: BusPassenger;
  origin: SeatPlace;
  /** O ônibus em que a escolha começa: o de origem, ou outro quando ele está lotado. */
  busId: string;
}

/** O ônibus aberto, quem está escolhido e a troca em andamento. */
export function useBoardingState(initialBusId: string) {
  const [state, setState] = useState<BoardingState>({
    busId: initialBusId,
    selectedId: null,
    tab: BOARDING_TABS.PLAN,
    swap: null,
  });

  function updateSwap(change: Partial<SeatSwap>) {
    setState((current) => ({ ...current, swap: current.swap && { ...current.swap, ...change } }));
  }

  return {
    ...state,
    selectTab: (tab: BoardingTab) => setState((current) => ({ ...current, tab })),
    openBus: (busId: string) => setState((current) => ({ ...current, busId, selectedId: null })),
    /** Escolher de novo a mesma pessoa desmarca. */
    togglePassenger: (id: string) =>
      setState((current) => ({ ...current, selectedId: current.selectedId === id ? null : id })),
    clearSelection: () => setState((current) => ({ ...current, selectedId: null })),
    startSwap: ({ passenger, origin, busId }: StartSwapInput) =>
      setState((current) => ({
        ...current,
        busId,
        tab: BOARDING_TABS.PLAN,
        swap: { passenger, origin, target: null, lostSeat: null },
      })),
    /** Volta à ficha, no ônibus de onde a pessoa não saiu. */
    cancelSwap: () =>
      setState((current) => ({ ...current, busId: current.swap?.origin.busId ?? current.busId, swap: null })),
    /** Mudar de ônibus na troca desfaz a poltrona escolhida no anterior. */
    browseSwapBus: (busId: string) =>
      setState((current) => {
        if (current.busId === busId) return current;

        return { ...current, busId, swap: current.swap && { ...current.swap, target: null, lostSeat: null } };
      }),
    chooseTarget: (target: SeatPlace) => updateSwap({ target, lostSeat: null }),
    clearTarget: () => updateSwap({ target: null }),
    loseTarget: (lostSeat: SeatPlace) => updateSwap({ target: null, lostSeat }),
    finishSwap: (busId: string) => setState((current) => ({ ...current, busId, swap: null })),
  };
}

export type BoardingStateApi = ReturnType<typeof useBoardingState>;
