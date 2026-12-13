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
    title: 'ABISMO & FORJA',
    subtitle: 'EXPANSÃO BASE',
    visualDna: 'Quitina bioluminescente rosa + ferro forjado em magma vulcânico',
    biomeRule: 'Criaturas de pressão extrema & cavaleiros de obsidiana',
    bannerBg: '#9E1B5E',
    bannerAccent: '#FF70C2',
    rowTint: 'rgba(255, 42, 157, 0.22)',
    maxSlots: 5,
    characterIds: ['neon_crab', 'lava_knight'],
  },
  {
    id: 'cyber_arcane',
    code: 'LOTE 02',
    title: 'CYBER-ARCANO',
    subtitle: 'NOVO · ATIVO',
    visualDna: 'Chamas espectrais ciano + armaduras de obsidiana e runas abissais',
    biomeRule: 'Senhores das foices e entidades arcanas do Castelo Crepuscular',
    bannerBg: '#0E5866',
    bannerAccent: '#54FFE8',
    rowTint: 'rgba(46, 232, 232, 0.16)',
    maxSlots: 5,
    characterIds: ['soul_reaper', 'musg', 'curupira'],
  },
  {
    id: 'stellar_ruins',
    code: 'LOTE 03',
    title: 'RUÍNAS ESTELARES',
    subtitle: 'EM PRODUÇÃO',
    visualDna: 'Pedra crepuscular dourada + silhuetas astrais e mantos rasgados',
    biomeRule: 'Guardiões antigos da Cidadela sob a Lua Dourada',
    bannerBg: '#4A2B82',
    bannerAccent: '#FFD166',
    rowTint: 'rgba(180, 92, 255, 0.18)',
    maxSlots: 5,
    characterIds: [],
  },
];

export const PALETTE_OPTIONS: Array<{
  id: PaletteId;
  label: string;
  swatch: string;
  filterCss: string;
  afterimageOverride?: string;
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
];

export function getPaletteSpec(id: PaletteId) {
  return PALETTE_OPTIONS.find((p) => p.id === id) ?? PALETTE_OPTIONS[0];
}
