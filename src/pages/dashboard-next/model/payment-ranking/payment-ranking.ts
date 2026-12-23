import type { OverviewCongregation } from "../event-overview";

/** A partir deste percentual pago a barra fica verde, como no desenho. */
const ON_TRACK_PERCENTAGE = 75;

export interface RankedCongregation extends OverviewCongregation {
  /** Posição no circuito, do maior para o menor percentual pago. */
  position: number;
}

export function isPaymentOnTrack(paidPercentage: number): boolean {
  return paidPercentage >= ON_TRACK_PERCENTAGE;
}

function rank(congregations: readonly OverviewCongregation[]): RankedCongregation[] {
  return congregations.map((congregation, index) => ({ ...congregation, position: index + 1 }));
}

function hasPercentage(
  congregation: RankedCongregation,
): congregation is RankedCongregation & { paidPercentage: number } {
  return congregation.paidPercentage !== null;
}

/** As primeiras do ranking, na ordem da API. */
export function getTopPaidCongregations(
  congregations: readonly OverviewCongregation[],
  limit: number,
): RankedCongregation[] {
  return rank(congregations).slice(0, limit);
}

/**
 * As de menor percentual pago, da menor para a maior. Quem não tem percentual fica de fora: não há
 * o que cobrar de uma congregação sem inscritos ou sem valor a receber. No empate vale a ordem da
 * API, a mesma que ela usa para escolher a pendência de menor pagamento.
 */
export function getLowestPaidCongregations(
  congregations: readonly OverviewCongregation[],
  limit: number,
): RankedCongregation[] {
  return rank(congregations)
    .filter(hasPercentage)
    .sort((first, second) => first.paidPercentage - second.paidPercentage)
    .slice(0, limit);
}
