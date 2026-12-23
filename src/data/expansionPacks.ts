import type { ExpansionPackSpec, PaletteId } from '../types/game';
import { t } from '../i18n';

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
    id: 'brazil_legends',
    code: t('LOTE 01'),
    title: t('LENDAS DO BRASIL'),
    subtitle: t('ATIVO'),
    visualDna: t('Encantados das matas, rios e igapós do folclore brasileiro'),
    biomeRule: t('Folclore brasileiro + o Ceifador como chefe final até o Modo História'),
    bannerBg: '#1F5B34',
    bannerAccent: '#8FE36B',
    rowTint: 'rgba(98, 200, 90, 0.18)',
    crestSrc: './ui/crests/crest_cyber_arcane.png',
    maxSlots: 6,
    // Quem libera quem na Horda: ver `unlocks` em data/hordeConfig.ts
    characterIds: ['curupira', 'musg', 'cuca', 'soul_reaper'],
    upcoming: ['CAIPORA', 'CORPO SECO'],
  },
  {
    id: 'abyss_forge',
    code: t('LOTE 02'),
    title: t('ABISMO NEON'),
    subtitle: t('EXPANSÃO FUTURA'),
    visualDna: t('Bloqueado · expansão futura'),
    biomeRule: t('Criaturas bioluminescentes de pressão extrema e senhores das foices'),
    bannerBg: '#9E1B5E',
    bannerAccent: '#FF70C2',
    rowTint: 'rgba(255, 42, 157, 0.22)',
    crestSrc: './ui/crests/crest_abyss_forge.png',
    maxSlots: 5,
    // Lançamento futuro: 'neon_crab' com sprite novo. Até lá só aparece como mini-vilão e chefe.
    characterIds: [],
    upcoming: [t('CARANGUEJO')],
  },
  {
    id: 'stellar_ruins',
    code: t('LOTE 03'),
    title: t('RUÍNAS ESTELARES'),
    subtitle: t('EXPANSÃO ASTRAL'),
    visualDna: t('Pedra crepuscular dourada + silhuetas astrais e mantos rasgados'),
    biomeRule: t('Guardiões antigos da Cidadela sob a Lua Dourada'),
    bannerBg: '#4A2B82',
    bannerAccent: '#FFD166',
    rowTint: 'rgba(180, 92, 255, 0.18)',
    crestSrc: './ui/crests/crest_stellar_ruins.png',
    maxSlots: 5,
    characterIds: [],
    unlockRequirement: {
      label: t('VENÇA A HORDA, ZERE O MODO ARCADE OU ACUMULE 3 VITÓRIAS 1x1'),
      targetFightWins: 3,
      orHordeClear: true,
      rewardSummary: t('LIBERA BOSS RUSH, SELEÇÃO DAS 7 ARENAS NO 1x1 & PALETAS ASTRAIS (ESTELAR / NEBULOSA)'),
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
    label: t('ESTELAR'),
    swatch: '#C98BFF',
    filterCss: 'hue-rotate(245deg) saturate(1.38) brightness(1.06)',
    afterimageOverride: '#C98BFF',
    unlockHint: t('1 vitória 1x1 ou 1.500 pts no Modo Horda'),
  },
  {
    id: 'nebula',
    label: t('NEBULOSA'),
    swatch: '#4DFFF0',
    filterCss: 'hue-rotate(190deg) contrast(1.12) saturate(1.42)',
    afterimageOverride: '#4DFFF0',
    unlockHint: t('Desbloqueie o Lote 03 (Horda ou 3 vitórias 1x1)'),
  },
];

export function getPaletteSpec(id: PaletteId) {
  return PALETTE_OPTIONS.find((p) => p.id === id) ?? PALETTE_OPTIONS[0];
}
