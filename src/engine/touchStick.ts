/**
 * Leitura do direcional na tela. O centro vai atrás do dedo: por mais longe que ele tenha ido para um
 * lado, voltar um pouco já vira. Com o centro fixo, era preciso atravessar o direcional inteiro.
 */

/** Distância máxima entre o centro e o dedo, em partes do raio */
const LEASH = 0.55;

/** `normX` vai de -1 a 1. Guarde o `anchorX` devolvido para a próxima leitura. */
export function readStickX(anchorX: number, pointerX: number, radius: number): { anchorX: number; normX: number } {
  const leash = radius * LEASH;
  const anchor = Math.max(pointerX - leash, Math.min(pointerX + leash, anchorX));
  return { anchorX: anchor, normX: (pointerX - anchor) / radius };
}

export function stickDir(normX: number, deadzone: number): -1 | 0 | 1 {
  return normX < -deadzone ? -1 : normX > deadzone ? 1 : 0;
}

/** Onde desenhar a bolinha: no fim da corda ela encosta na borda. */
export function knobX(normX: number, radius: number): number {
  return (normX / LEASH) * radius;
}
