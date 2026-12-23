import type { ExpansionPackSpec, PaletteId } from '../types/game';

/**
 * ============================================================================
 * EXPANSION_PACKS — LOTES TEMÁTICOS (ESTILO BLAZBLUE: CROSS TAG BATTLE)
 * ============================================================================
 * Cada objeto abaixo renderiza uma fileira horizontal na Tela de Seleção com:
 * - Banner temático exclusivo à esquerda (cor e brasão do lote)
 * - 5 slots de lutadores à direita (slots livres exibem automaticamente `◆`)
 *
 * Para lançar um novo personagem em um lote existente:
 *   -> Basta adicionar o `CharacterId` no array `characterIds` do lote!
 * Para abrir um novo Lote Temático nas férias:
 *   -> Basta adicionar um novo objeto neste array `EXPANSION_PACKS`!
 */
export const EXPANSION_PACKS: ExpansionPackSpec[] = [
  {
    id: 'abyss_forge',
    code: 'LOTE 01',
    title: 'ABISMO NEON',
    subtitle: 'EM BREVE',
    visualDna: 'Quitina bioluminescente rosa + plasma elétrico de águas profundas',
    biomeRule: 'Criaturas bioluminescentes de pressão extrema e monstros abissais',
    bannerBg: '#9E1B5E',
    bannerAccent: '#FF70C2',
    rowTint: 'rgba(255, 42, 157, 0.22)',
    crestSrc: './ui/crests/crest_abyss_forge.png',
    maxSlots: 5,
    // 'neon_crab' volta aqui quando o sprite novo for lançado (hoje é chefe/mini-vilão)
    characterIds: [],
  },
  {
    id: 'cyber_arcane',
    code: 'LOTE 02',
    title: 'CYBER-ARCANO',
    subtitle: 'NOVO · ATIVO',
    visualDna: 'Chamas espectrais ciano + armaduras de obsidiana e entidades místicas',
    biomeRule: 'Senhores das foices, monstros de lodo e lendas do folclore arcano',
    bannerBg: '#0E5866',
    bannerAccent: '#54FFE8',
    rowTint: 'rgba(46, 232, 232, 0.16)',
    crestSrc: './ui/crests/crest_cyber_arcane.png',
    maxSlots: 5,
    characterIds: ['soul_reaper', 'musg', 'curupira', 'cuca'],
  },
  {
    id: 'stellar_ruins',
    code: 'LOTE 03',
    title: 'RUÍNAS ESTELARES',
    subtitle: 'EXPANSÃO ASTRAL',
    visualDna: 'Pedra crepuscular dourada + silhuetas astrais e mantos rasgados',
    biomeRule: 'Guardiões antigos da Cidadela sob a Lua Dourada',
    bannerBg: '#4A2B82',
    bannerAccent: '#FFD166',
    rowTint: 'rgba(180, 92, 255, 0.18)',
    crestSrc: './ui/crests/crest_stellar_ruins.png',
    maxSlots: 5,
    characterIds: [],
    unlockRequirement: {
      label: 'VENÇA A HORDA, ZERE O MODO ARCADE OU ACUMULE 3 VITÓRIAS 1x1',
      targetFightWins: 3,
      orHordeClear: true,
      rewardSummary: 'LIBERA BOSS RUSH, SELEÇÃO DAS 7 ARENAS NO 1x1 & PALETAS ASTRAIS (ESTELAR / NEBULOSA)',
      unlockedPalettes: ['astral', 'nebula'],
    },
  },
];

export const PALETTE_OPTIONS: Array<{
  id: PaletteId;
  label: string;
  swatch: string;
  filterCss: string;
  afterimageOverride?: string;
  unlockHint?: string;
}> = [
  {
    id: 'original',
    label: 'ORIGINAL',
    swatch: '#FF2A9D',
    filterCss: 'none',
  },
  {
    id: 'eclipse',
    label: 'ECLIPSE',
    swatch: '#00FFE5',
    filterCss: 'hue-rotate(155deg) saturate(1.25)',
    afterimageOverride: '#00FFE5',
  },
  {
    id: 'solar',
    label: 'SOLAR',
    swatch: '#FFD93D',
    filterCss: 'hue-rotate(-55deg) saturate(1.3) brightness(1.08)',
    afterimageOverride: '#FFD93D',
  },
  {
    id: 'astral',
    label: 'ESTELAR',
    swatch: '#C98BFF',
    filterCss: 'hue-rotate(245deg) saturate(1.38) brightness(1.06)',
    afterimageOverride: '#C98BFF',
    unlockHint: '1 vitória 1x1 ou 1.500 pts no Modo Horda',
  },
  {
    id: 'nebula',
    label: 'NEBULOSA',
    swatch: '#4DFFF0',
    filterCss: 'hue-rotate(190deg) contrast(1.12) saturate(1.42)',
    afterimageOverride: '#4DFFF0',
    unlockHint: 'Desbloqueie o Lote 03 (Horda ou 3 vitórias 1x1)',
  },
];

export function getPaletteSpec(id: PaletteId) {
  return PALETTE_OPTIONS.find((p) => p.id === id) ?? PALETTE_OPTIONS[0];
}
