import { useState } from "react";

import {
  BUS_FILTERS,
  filterDayBuses,
  pickInitialOccupancyDayId,
  type BusFilter,
  type BusOccupancy,
  type EventDayOccupancy,
} from "@/entities/bus";
import { usePagination } from "@/shared/lib";

/** Ônibus por página no desktop, como no `v3`. */
export const BUS_OCCUPANCY_PAGE_SIZE = 4;

export interface BusOccupancyState {
  /** `undefined` só num evento sem dias. */
  selectedDay: EventDayOccupancy | undefined;
  filter: BusFilter;
  /** Todos os ônibus do filtro, para o carrossel. */
  filteredBuses: BusOccupancy[];
  /** Os da página atual, para o desktop. */
  pageBuses: BusOccupancy[];
  page: number;
  totalPages: number;
  /** A última navegação voltou uma página: os ônibus entram pelo lado contrário. */
  isGoingBack: boolean;
  selectDay: (dayId: string) => void;
  selectFilter: (filter: BusFilter) => void;
  setPage: (page: number) => void;
}

/**
 * Dia, filtro e página da ocupação. Trocar o dia volta ao filtro Todos, e trocar o dia ou o filtro
 * volta à primeira página. Se uma atualização tirar da lista o dia ou a página abertos, valem o dia
 * inicial e a última página que existe.
 */
export function useBusOccupancyState(days: EventDayOccupancy[]): BusOccupancyState {
  const [chosenDayId, setChosenDayId] = useState<string | null>(null);
  const [filter, setFilter] = useState<BusFilter>(BUS_FILTERS.ALL);
  const [isGoingBack, setIsGoingBack] = useState(false);
  const { page: requestedPage, setPage: requestPage, reset } = usePagination();

  const initialDayId = pickInitialOccupancyDayId(days);
  const selectedDay = days.find((day) => day.id === chosenDayId) ?? days.find((day) => day.id === initialDayId);
  const filteredBuses = filterDayBuses(selectedDay?.buses ?? [], filter);
  const totalPages = Math.max(1, Math.ceil(filteredBuses.length / BUS_OCCUPANCY_PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);
  const firstIndex = (page - 1) * BUS_OCCUPANCY_PAGE_SIZE;

  function setPage(nextPage: number) {
    setIsGoingBack(nextPage < page);
    requestPage(nextPage);
  }

  function returnToFirstPage() {
    setIsGoingBack(false);
    reset();
  }

  function selectDay(dayId: string) {
    setChosenDayId(dayId);
    setFilter(BUS_FILTERS.ALL);
    returnToFirstPage();
  }

  function selectFilter(nextFilter: BusFilter) {
    setFilter(nextFilter);
    returnToFirstPage();
  }

  return {
    selectedDay,
    filter,
    filteredBuses,
    pageBuses: filteredBuses.slice(firstIndex, firstIndex + BUS_OCCUPANCY_PAGE_SIZE),
    page,
    totalPages,
    isGoingBack,
    selectDay,
    selectFilter,
    setPage,
  };
}
