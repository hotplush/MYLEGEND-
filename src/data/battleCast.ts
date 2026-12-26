import type { CharacterId, GameMode } from '../types/game';
import { BOSS_RUSH_STAGES } from '../modes/stageManager';
import { CHARACTERS_DB } from './charactersDb';
import { HORDE_BIOMES, HORDE_BOSS, HORDE_ENDLESS } from './hordeConfig';

/** Quem pode aparecer na luta: só esses sprites são carregados. */
export function getBattleCast(
  mode: GameMode,
  p1: CharacterId,
  p2: CharacterId,
  biomeIndex: number,
  squad: CharacterId[] = [],
  endless = false
): CharacterId[] {
  const cast = new Set<CharacterId>([p1, ...squad]);
  const waves =
    mode === 'horde'
      ? (HORDE_BIOMES[biomeIndex]?.waves ?? [])
      : mode === 'boss_rush'
        ? BOSS_RUSH_STAGES.flatMap((s) => s.waves)
        : null;
  if (endless) {
    for (const mob of HORDE_ENDLESS.mobs) cast.add(mob.id);
    for (const id of HORDE_ENDLESS.challengers) cast.add(id);
  } else if (waves) {
    for (const wave of waves) for (const group of wave.enemies) cast.add(group.characterId);
    if (mode === 'horde' && biomeIndex === HORDE_BIOMES.length - 1) {
      for (const g of Object.values(HORDE_BOSS.reinforcements).flat()) cast.add(g.characterId);
    }
  } else {
    cast.add(p2);
  }
  // Criaturas invocadas pelos golpes
  for (const id of [...cast]) {
    for (const special of CHARACTERS_DB[id].specials) {
      for (const mod of special.modules ?? []) if (mod.kind === 'summon') cast.add(mod.characterId);
    }
  }
  return [...cast];
}
