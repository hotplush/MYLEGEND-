/**
 * Sorteio da luta. O que muda o resultado usa um destes três; o que é só visual ou som usa `Math.random`.
 * Assim desenhar mais ou menos, ligar o Modo Leve ou mudar uma faísca não muda a luta, e a mesma semente
 * com os mesmos comandos repete a mesma partida.
 */
export type Random = () => number;

export interface Dice {
  /** Ondas sorteadas e cartas de bênção */
  horde: Random;
  /** Erupções, itens que caem, alvos de golpes que se espalham */
  combat: Random;
  /** Decisões da CPU */
  ai: Random;
}

/** mulberry32: curto, rápido e igual em qualquer aparelho. */
function seeded(seed: number): Random {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let n = Math.imul(s ^ (s >>> 15), s | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

export const newSeed = (): number => Math.floor(Math.random() * 4294967296);

/** Um sorteio não anda quando o outro é usado: cada um tem a sua sequência. */
export const newDice = (seed: number): Dice => ({
  horde: seeded(seed ^ 0x1f83d9ab),
  combat: seeded(seed ^ 0x5be0cd19),
  ai: seeded(seed ^ 0x9b05688c),
});
