import { pluralize } from "@/shared/lib";

/**
 * Quem pode inscrever depois que o evento for publicado, na orientação do circuito sem evento:
 * "os coordenadores das 12 congregações". Com uma só, o número sai ("da congregação"), porque
 * "da 1 congregação" não se diz; sem a contagem, a frase fica sem número.
 */
export function describeEnrollingCongregations(count: number | undefined): string {
  if (count === undefined) return "";
  if (count === 1) return " da congregação";

  return ` das ${count} ${pluralize(count, "congregação", "congregações")}`;
}
