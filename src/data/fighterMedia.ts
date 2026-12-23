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
  /** Banner vertical 4:5 HD exibido no centro da Tela de Seleção (Solo e Fight 1×1) */
  bannerSrc?: string;
  /** Animação WebP/GIF 16:9 exibida ao vivo na Tela de Confronto (VS) */
  gifSrc?: string;
  naturalFacing: 'right' | 'left';
}

export const FIGHTER_MEDIA: Partial<Record<CharacterId, FighterMediaSpec>> = {
  neon_crab: {
    tileSrc: './vs/tile_neon_crab.jpg',
    bannerSrc: './ui/banners_select/neon_crab.webp',
    gifSrc: './vs/vs_neon_crab.webp',
    naturalFacing: 'right',
  },
  soul_reaper: {
    tileSrc: './vs/tile_ceifador_v2.jpg',
    bannerSrc: './ui/banners_select/ceifador.webp',
    naturalFacing: 'right',
  },
  musg: {
    tileSrc: './vs/tile_caboclo.jpg',
    bannerSrc: './ui/banners_select/caboclo.webp',
    naturalFacing: 'right',
  },
  curupira: {
    tileSrc: './vs/tile_curupira_v2.jpg',
    bannerSrc: './ui/banners_select/curupira.webp',
    naturalFacing: 'right',
  },
  cuca: {
    tileSrc: './vs/tile_cuca.jpg',
    bannerSrc: './ui/banners_select/cuca.webp',
    naturalFacing: 'right',
  },
  reaper_boss: {
    tileSrc: './sprites/reaper/reaper_portrait.png',
    bannerSrc: './sprites/reaper/reaper_portrait.png',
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

export interface FighterActionIcons {
  atk: string;
  special1: string;
  special2: string;
  special3: string;
}

export const COMMON_ACTION_ICONS = {
  def: './ui/icons/common_def.png',
  grab: './ui/icons/common_grab.png',
  dash: './ui/icons/common_dash.png',
  jump: './ui/icons/common_jump.png',
} as const;

export const FIGHTER_ACTION_ICONS: Partial<Record<CharacterId, FighterActionIcons>> = {
  musg: {
    atk: './ui/icons/caboclo_atk.png',
    special1: './ui/icons/caboclo_sp1.png',
    special2: './ui/icons/caboclo_sp2.png',
    special3: './ui/icons/caboclo_sp3.png',
  },
  cuca: {
    atk: './ui/icons/cuca_atk.png',
    special1: './ui/icons/cuca_sp1.png',
    special2: './ui/icons/cuca_sp2.png',
    special3: './ui/icons/cuca_sp3.png',
  },
  soul_reaper: {
    atk: './ui/icons/ceifador_atk.png',
    special1: './ui/icons/ceifador_sp1.png',
    special2: './ui/icons/ceifador_sp2.png',
    special3: './ui/icons/ceifador_sp3.png',
  },
  curupira: {
    atk: './ui/icons/curupira_atk.png',
    special1: './ui/icons/curupira_sp1.png',
    special2: './ui/icons/curupira_sp2.png',
    special3: './ui/icons/curupira_sp3.png',
  },
};

export function getFighterActionIcons(charId: CharacterId): FighterActionIcons {
  return (
    FIGHTER_ACTION_ICONS[charId] ?? {
      atk: COMMON_ACTION_ICONS.grab,
      special1: COMMON_ACTION_ICONS.jump,
      special2: COMMON_ACTION_ICONS.jump,
      special3: COMMON_ACTION_ICONS.jump,
    }
  );
}
