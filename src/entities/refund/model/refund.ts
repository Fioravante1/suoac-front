export const REFUND_STATUSES = {
  PENDING: "PENDING",
  IN_PROGRESS: "IN_PROGRESS",
  REFUNDED: "REFUNDED",
} as const;

export type CongregationRefundStatus = (typeof REFUND_STATUSES)[keyof typeof REFUND_STATUSES];

export const REFUND_STATUS_LABELS: Record<CongregationRefundStatus, string> = {
  [REFUND_STATUSES.PENDING]: "Pendente",
  [REFUND_STATUSES.IN_PROGRESS]: "Em andamento",
  [REFUND_STATUSES.REFUNDED]: "Devolvido",
};

export interface Refund {
  id: string;
  eventId: string;
  congregationId: string;
  congregationName: string;
  amount: string;
  refundedAt: string;
  observations: string | null;
  registeredById: string;
  createdAt: string;
}

export interface CongregationRefundSummary {
  congregationId: string;
  congregationName: string;
  totalPassengers: number;
  paidPassengers: number;
  totalReceived: string;
  totalRefunded: string;
  pendingAmount: string;
  refundedPercentage: number;
  status: CongregationRefundStatus;
}

export interface EventRefundsTotals {
  affectedPassengers: number;
  affectedCongregations: number;
  paidPassengers: number;
  totalReceived: string;
  totalRefunded: string;
  totalPending: string;
  refundedPercentage: number;
  totalCongregations: number;
  settledCongregations: number;
}

export interface EventRefundsSummary {
  totals: EventRefundsTotals;
  congregations: CongregationRefundSummary[];
}
