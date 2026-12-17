import type { CharacterId } from '../types/game';

/**
 * ============================================================================
 * FIGHTER_MEDIA — TILES, GIFs DE CONFRONTO (VS) E ESPELHAMENTO AUTOMÁTICO
 * ============================================================================
 * - `tileSrc`: arte estática 32-bit exibida na grade de seleção e fallback da tela VS.
 * - `gifSrc`: animação GIF 640×360 exibida ao vivo na tela VS.
 * - `naturalFacing`: direção para onde o personagem olha na imagem/GIF original ('right' ou 'left').
 *   O motor usa `shouldMirrorFighterMedia(charId, side)` para espelhar automaticamente:
 *   - Lado ESQUERDO (P1) deve sempre olhar para a DIREITA (→).
 *   - Lado DIREITO (P2/CPU) deve sempre olhar para a ESQUERDA (←).
 */
export interface FighterMediaSpec {
  tileSrc: string;
  gifSrc?: string;
  naturalFacing: 'right' | 'left';
}

export const FIGHTER_MEDIA: Partial<Record<CharacterId, FighterMediaSpec>> = {
  neon_crab: {
    tileSrc: './vs/tile_neon_crab.jpg',
    gifSrc: './vs/gif_neon_crab.gif',
    naturalFacing: 'right',
  },
  soul_reaper: {
    tileSrc: './vs/tile_soul_reaper.jpg',
    gifSrc: './vs/gif_soul_reaper.gif',
    naturalFacing: 'right',
  },
  musg: {
    tileSrc: './vs/tile_musg.jpg',
    gifSrc: './vs/gif_musg.gif',
    naturalFacing: 'right',
  },
  curupira: {
    tileSrc: './vs/tile_curupira.jpg',
    gifSrc: './vs/gif_curupira.gif',
    naturalFacing: 'right',
  },
};

/**
 * Artes especiais de confronto 16:9 preservadas em public/vs/ para futuras galerias ou modos especiais.
 */
export const CLASH_ARTWORK_PAIRS: Array<{
  a: CharacterId;
  b: CharacterId;
  src: string;
}> = [
  { a: 'neon_crab', b: 'soul_reaper', src: './vs/clash_neon_crab_vs_soul_reaper.jpg' },
  { a: 'musg', b: 'soul_reaper', src: './vs/clash_musg_vs_soul_reaper.jpg' },
];

/**
 * Calcula automaticamente se a imagem/tile ou GIF deve ser espelhado horizontalmente (`scaleX(-1)`)
 * para garantir que o lutador da esquerda sempre olhe para a direita e o da direita sempre olhe para a esquerda.
 */
export function shouldMirrorFighterMedia(
  charId: CharacterId,
  side: 'left' | 'right'
): boolean {
  const natural = FIGHTER_MEDIA[charId]?.naturalFacing ?? 'right';
  const desiredFacing: 'right' | 'left' = side === 'left' ? 'right' : 'left';
  return natural !== desiredFacing;
}
