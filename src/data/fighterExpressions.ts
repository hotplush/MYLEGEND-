import type { CharacterId } from '../types/game';

/**
 * Guardado para o modo história. As artes estão em docs/arte/expressoes, fora do pacote do jogo:
 * para usar, mova a pasta para public/ui/expressoes. Mesma ordem das folhas do dono
 * (ver scripts/build_expressoes.py).
 */
export type FighterExpression = 'calmo' | 'serio' | 'furia' | 'sorriso' | 'dor' | 'aura';

const WITH_EXPRESSIONS: CharacterId[] = ['curupira', 'cuca', 'musg', 'soul_reaper'];

/** Retrato do busto, olhando para a direita. `null` = ainda não tem arte de expressão. */
export function getExpressionSrc(id: CharacterId, expression: FighterExpression): string | null {
  return WITH_EXPRESSIONS.includes(id) ? `./ui/expressoes/${id}_${expression}.webp` : null;
}
