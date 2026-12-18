/**
 * Contraste WCAG 2 entre duas cores, para testes que conferem a legibilidade de um componente
 * nos dois temas a partir dos tokens resolvidos do CSS (ver `createTokenResolver`).
 */

function relativeLuminance(hexColor: string): number {
  const channels = hexColor
    .replace("#", "")
    .match(/../g)
    ?.map((channel) => parseInt(channel, 16) / 255)
    .map((channel) => (channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));

  if (!channels || channels.length !== 3) {
    throw new Error(`Cor fora do formato #rrggbb: ${hexColor}`);
  }

  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function contrastRatio(first: string, second: string): number {
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a);

  return (lighter + 0.05) / (darker + 0.05);
}
