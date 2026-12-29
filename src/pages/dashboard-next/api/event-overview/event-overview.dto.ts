import type { CongregationListStatus } from "@/entities/congregation";

import type { EventOverview, OverviewAlert } from "../../model";

/** Forma do backend para a visão geral do evento. */
export interface EventOverviewDto {
  congregations: OverviewCongregationDto[];
  alerts: OverviewAlert[];
}

interface OverviewCongregationDto {
  congregationId: string;
  name: string;
  passengers: number;
  totalExpected: string;
  totalReceived: string;
  paidPercentage: number | null;
  listStatus: CongregationListStatus;
}

/** Converte o DTO do backend no model usado no frontend. */
export function mapEventOverview(dto: EventOverviewDto): EventOverview {
  return {
    congregations: dto.congregations.map(({ congregationId, name, passengers, paidPercentage, listStatus }) => ({
      id: congregationId,
      name,
      passengers,
      paidPercentage,
      listStatus,
    })),
    alerts: dto.alerts,
  };
}
